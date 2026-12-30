// 문의사항(inquiry) 컬렉션 생성 + 3개월(90일) 자동 삭제 TTL 인덱스
//
// 실행 (mongosh):
//   mongosh "<MONGODB_URI>" --file chatbot/backend/scripts/mongo/create-inquiry-collection.js
//
// 대상: halla-chatbot-stg DB의 inquiry-stg, halla-chatbot-prod DB의 inquiry-prod
//       (Spring: database=halla-chatbot${app.mongodb-suffix}, collection=inquiry${app.mongodb-suffix})
//       (Admin : get_collection("inquiry") → inquiry-stg / inquiry-prod)
//
// 참고: 백엔드(InquiryTtlIndexInitializer)도 시작할 때 같은 TTL 인덱스를 만들기 때문에
//       이 스크립트를 꼭 돌릴 필요는 없습니다. 배포 전에 DB를 미리 준비하거나,
//       인덱스가 제대로 걸렸는지 확인할 때 사용하세요. 여러 번 실행해도 안전합니다.

const RETENTION_DAYS = 90;
const TTL_SECONDS = RETENTION_DAYS * 24 * 60 * 60;

// 실행 전에 바꾸고 싶으면: mongosh ... --eval 'var ENVS=["stg"]' --file ...
const targetEnvs = (typeof ENVS !== 'undefined') ? ENVS : ['stg', 'prod'];

// 저장되는 문서 형태 검증 (잘못된 데이터가 들어오지 않도록 최소한만 검사)
const validator = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['type', 'title', 'content', 'created_at'],
    properties: {
      type: { enum: ['answer_error', 'system_error', 'suggestion', 'etc'] },
      title: { bsonType: 'string', maxLength: 100 },
      content: { bsonType: 'string', maxLength: 2000 },
      language: { bsonType: 'string' },
      created_at: { bsonType: 'date' },
      attachments: {
        bsonType: 'array',
        maxItems: 3,
        items: {
          bsonType: 'object',
          required: ['name', 'content_type', 'data'],
          properties: {
            name: { bsonType: 'string' },
            content_type: { bsonType: 'string' },
            size: { bsonType: ['long', 'int'] },
            data: { bsonType: 'string' },
          },
        },
      },
    },
  },
};

for (const env of targetEnvs) {
  const dbName = `halla-chatbot-${env}`;
  const collName = `inquiry-${env}`;
  const target = db.getSiblingDB(dbName);

  const exists = target.getCollectionNames().includes(collName);
  if (!exists) {
    target.createCollection(collName, { validator, validationLevel: 'moderate' });
    print(`[${dbName}] 컬렉션 생성: ${collName}`);
  } else {
    target.runCommand({ collMod: collName, validator, validationLevel: 'moderate' });
    print(`[${dbName}] 기존 컬렉션 검증 규칙 갱신: ${collName}`);
  }

  const coll = target.getCollection(collName);
  const ttl = coll.getIndexes().find((i) => i.name === 'created_at_ttl');

  if (ttl && ttl.expireAfterSeconds !== TTL_SECONDS) {
    // 보관 기간이 바뀐 경우: 인덱스를 다시 만들지 않고 기간만 수정
    target.runCommand({ collMod: collName, index: { name: 'created_at_ttl', expireAfterSeconds: TTL_SECONDS } });
    print(`[${dbName}] TTL 보관 기간 변경: ${ttl.expireAfterSeconds}s → ${TTL_SECONDS}s`);
  } else if (!ttl) {
    coll.createIndex({ created_at: 1 }, { name: 'created_at_ttl', expireAfterSeconds: TTL_SECONDS });
    print(`[${dbName}] TTL 인덱스 생성: created_at 기준 ${RETENTION_DAYS}일 뒤 자동 삭제`);
  } else {
    print(`[${dbName}] TTL 인덱스 이미 있음 (${RETENTION_DAYS}일)`);
  }

  // 관리자 페이지 유형 필터 + 최신순 정렬용
  coll.createIndex({ type: 1, created_at: -1 }, { name: 'type_created_at' });
}
