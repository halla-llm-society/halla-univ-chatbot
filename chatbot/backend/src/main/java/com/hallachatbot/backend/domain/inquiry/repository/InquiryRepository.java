package com.hallachatbot.backend.domain.inquiry.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.hallachatbot.backend.domain.inquiry.entity.Inquiry;

/**
 * <b>문의사항 데이터 접근 리포지토리</b>
 */
@Repository
public interface InquiryRepository extends MongoRepository<Inquiry, String> {
}
