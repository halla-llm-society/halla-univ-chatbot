# 문의사항 조회 API
# 챗봇 백엔드(Spring)가 저장한 inquiry-{env} 컬렉션을 읽기만 합니다.
# 문의는 created_at 기준 90일 뒤 MongoDB TTL 인덱스로 자동 삭제됩니다.

from datetime import timedelta, timezone
from typing import List, Optional
import logging
import math
import re

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from motor.motor_asyncio import AsyncIOMotorCollection
from pydantic import BaseModel

from app.db.mongodb import get_collection

router = APIRouter()
logger = logging.getLogger(__name__)

RETENTION_DAYS = 90

TYPE_LABELS = {
    "answer_error": "챗봇 답변 오류",
    "system_error": "시스템 오류",
    "suggestion": "기능 제안",
    "etc": "기타 문의",
}

get_inquiry_collection = get_collection("inquiry")


class InquirySummary(BaseModel):
    id: str
    type: str
    typeLabel: str
    title: str
    content: str
    language: Optional[str] = None
    attachmentCount: int
    createdAt: Optional[str] = None
    expiresAt: Optional[str] = None


class InquiryListResponse(BaseModel):
    data: List[InquirySummary]
    totalCount: int
    totalPages: int
    typeCounts: dict


class InquiryAttachment(BaseModel):
    name: str
    contentType: str
    size: int
    data: str


class InquiryDetail(InquirySummary):
    attachments: List[InquiryAttachment]


def _to_summary(doc: dict) -> dict:
    created = doc.get("created_at")
    # MongoDB 날짜는 UTC로 저장되지만 motor는 timezone 없는 값으로 돌려주므로 UTC를 붙여 보냄
    if created and created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    return {
        "id": str(doc["_id"]),
        "type": doc.get("type", "etc"),
        "typeLabel": TYPE_LABELS.get(doc.get("type"), "기타 문의"),
        "title": doc.get("title", ""),
        "content": doc.get("content", ""),
        "language": doc.get("language"),
        "attachmentCount": doc.get("attachment_count", len(doc.get("attachments") or [])),
        "createdAt": created.isoformat() if created else None,
        "expiresAt": (created + timedelta(days=RETENTION_DAYS)).isoformat() if created else None,
    }


@router.get("/inquiries", response_model=InquiryListResponse, summary="문의사항 목록")
async def get_inquiries(
    collection: AsyncIOMotorCollection = Depends(get_inquiry_collection),
    page: int = Query(1, ge=1),
    cnt: int = Query(20, ge=1, le=100),
    type: str = Query("all", description="all | answer_error | system_error | suggestion | etc"),
    search: str = Query("", description="제목/내용 검색어"),
):
    match = {}
    if type != "all":
        if type not in TYPE_LABELS:
            raise HTTPException(status_code=400, detail="Invalid inquiry type")
        match["type"] = type
    if search.strip():
        pattern = {"$regex": re.escape(search.strip()), "$options": "i"}
        match["$or"] = [{"title": pattern}, {"content": pattern}]

    try:
        total = await collection.count_documents(match)

        # 첨부 이미지 데이터(base64)는 목록에서 빼고 개수만 계산
        pipeline = [
            {"$match": match},
            {"$sort": {"created_at": -1}},
            {"$skip": (page - 1) * cnt},
            {"$limit": cnt},
            {"$project": {
                "type": 1, "title": 1, "content": 1, "language": 1, "created_at": 1,
                "attachment_count": {"$size": {"$ifNull": ["$attachments", []]}},
            }},
        ]
        docs = await collection.aggregate(pipeline).to_list(length=cnt)

        # 유형별 개수 (검색어 조건만 반영, 유형 필터는 제외해서 탭 숫자로 사용)
        count_match = {k: v for k, v in match.items() if k != "type"}
        counts_raw = await collection.aggregate([
            {"$match": count_match},
            {"$group": {"_id": "$type", "count": {"$sum": 1}}},
        ]).to_list(length=None)
        type_counts = {code: 0 for code in TYPE_LABELS}
        for item in counts_raw:
            if item["_id"] in type_counts:
                type_counts[item["_id"]] = item["count"]

        return InquiryListResponse(
            data=[InquirySummary(**_to_summary(d)) for d in docs],
            totalCount=total,
            totalPages=math.ceil(total / cnt) if total else 0,
            typeCounts=type_counts,
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching inquiries: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch inquiries",
        )


@router.get("/inquiries/{inquiry_id}", response_model=InquiryDetail, summary="문의사항 상세 (첨부 이미지 포함)")
async def get_inquiry_detail(
    inquiry_id: str,
    collection: AsyncIOMotorCollection = Depends(get_inquiry_collection),
):
    try:
        oid = ObjectId(inquiry_id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid inquiry id")

    doc = await collection.find_one({"_id": oid})
    if not doc:
        # 90일이 지나 자동 삭제됐거나 없는 문의
        raise HTTPException(status_code=404, detail="Inquiry not found")

    attachments = [
        InquiryAttachment(
            name=a.get("name", ""),
            contentType=a.get("content_type", "image/png"),
            size=a.get("size", 0),
            data=a.get("data", ""),
        )
        for a in (doc.get("attachments") or [])
    ]
    return InquiryDetail(**_to_summary(doc), attachments=attachments)
