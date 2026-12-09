package com.hallachatbot.backend.domain.inquiry.config;

import java.time.Duration;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.stereotype.Component;

import com.hallachatbot.backend.domain.inquiry.entity.Inquiry;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * <b>문의사항 TTL 인덱스 생성</b>
 *
 * <p>
 * 앱이 뜰 때 {@code created_at} 필드에 TTL 인덱스를 만들어, 문의가 저장된 지 90일(약 3개월)이 지나면
 * MongoDB가 자동으로 삭제하게 함. 이미 같은 인덱스가 있으면 아무것도 하지 않음.
 * </p>
 *
 * <ul>
 * <li>spring.data.mongodb.auto-index-creation 설정을 켜지 않아도 동작하도록 직접 생성</li>
 * <li>MongoDB TTL 작업은 약 60초마다 돌기 때문에 삭제가 정확히 그 시각에 일어나지는 않음</li>
 * <li>보관 기간을 바꾸려면 기존 인덱스(created_at_ttl)를 먼저 지워야 함 (같은 이름에 다른 옵션이면 생성 실패)</li>
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class InquiryTtlIndexInitializer {

	public static final Duration RETENTION = Duration.ofDays(90);

	private final MongoTemplate mongoTemplate;

	@EventListener(ApplicationReadyEvent.class)
	public void createTtlIndex() {
		try {
			mongoTemplate.indexOps(Inquiry.class).createIndex(
				new Index()
					.on("created_at", Sort.Direction.ASC)
					.expire(RETENTION)
					.named("created_at_ttl")
			);
			log.info("[Inquiry] TTL 인덱스 확인 완료 ({}일 뒤 자동 삭제)", RETENTION.toDays());
		} catch (Exception exception) {
			// 인덱스 생성 실패로 앱 전체가 죽지 않도록 로그만 남김
			log.error("[Inquiry] TTL 인덱스 생성 실패: {}", exception.getMessage(), exception);
		}
	}
}
