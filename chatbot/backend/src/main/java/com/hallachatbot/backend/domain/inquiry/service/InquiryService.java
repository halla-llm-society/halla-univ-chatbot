package com.hallachatbot.backend.domain.inquiry.service;

import com.hallachatbot.backend.domain.inquiry.dto.request.InquiryRequest;

/**
 * <b>문의사항 비즈니스 로직 처리 서비스</b>
 */
public interface InquiryService {

	/**
	 * <b>문의사항 등록</b>
	 * <ul>
	 * <li><b>동작:</b> 요청 DTO를 엔티티로 변환 후 MongoDB에 저장</li>
	 * <li><b>보관:</b> TTL 인덱스로 90일 뒤 자동 삭제</li>
	 * </ul>
	 *
	 * @param request 유효성 검증이 완료된 문의 요청 데이터
	 */
	void submitInquiry(InquiryRequest request);
}
