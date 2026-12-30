package com.hallachatbot.backend.domain.inquiry.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

import org.bson.Document;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.IndexDefinition;
import org.springframework.data.mongodb.core.index.IndexOperations;

import com.hallachatbot.backend.domain.inquiry.entity.Inquiry;

@ExtendWith(MockitoExtension.class)
class InquiryTtlIndexInitializerTest {

	private static final long NINETY_DAYS_SECONDS = 90L * 24 * 60 * 60;

	@InjectMocks
	private InquiryTtlIndexInitializer initializer;

	@Mock
	private MongoTemplate mongoTemplate;

	@Mock
	private IndexOperations indexOperations;

	@Test
	@DisplayName("앱 시작 시 created_at 기준 90일 뒤 삭제되는 TTL 인덱스를 만든다")
	void createTtlIndex_Success() {
		// given
		given(mongoTemplate.indexOps(Inquiry.class)).willReturn(indexOperations);

		// when
		initializer.createTtlIndex();

		// then
		ArgumentCaptor<IndexDefinition> captor = ArgumentCaptor.forClass(IndexDefinition.class);
		verify(indexOperations).createIndex(captor.capture());

		Document keys = captor.getValue().getIndexKeys();
		Document options = captor.getValue().getIndexOptions();

		assertThat(keys.get("created_at")).isEqualTo(1);
		assertThat(((Number)options.get("expireAfterSeconds")).longValue()).isEqualTo(NINETY_DAYS_SECONDS);
		assertThat(options.get("name")).isEqualTo("created_at_ttl");
	}

	@Test
	@DisplayName("인덱스 생성에 실패해도 예외를 밖으로 던지지 않는다 (앱 기동은 계속됨)")
	void createTtlIndex_FailureIsSwallowed() {
		// given
		given(mongoTemplate.indexOps(Inquiry.class)).willReturn(indexOperations);
		given(indexOperations.createIndex(any(IndexDefinition.class)))
			.willThrow(new RuntimeException("MongoDB 연결 실패"));

		// when & then
		assertThatCode(() -> initializer.createTtlIndex()).doesNotThrowAnyException();
	}
}
