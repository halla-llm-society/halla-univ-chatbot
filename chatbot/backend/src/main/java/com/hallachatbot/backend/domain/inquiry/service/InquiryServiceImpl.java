package com.hallachatbot.backend.domain.inquiry.service;

import org.springframework.stereotype.Service;

import com.hallachatbot.backend.domain.inquiry.dto.request.InquiryRequest;
import com.hallachatbot.backend.domain.inquiry.entity.Inquiry;
import com.hallachatbot.backend.domain.inquiry.repository.InquiryRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class InquiryServiceImpl implements InquiryService {

	private final InquiryRepository inquiryRepository;

	@Override
	public void submitInquiry(InquiryRequest request) {
		Inquiry saved = inquiryRepository.save(request.toEntity());
		log.info("[Inquiry] 문의 저장 성공 id={}, type={}, attachments={}",
			saved.getId(), saved.getType(), saved.getAttachments().size());
	}
}
