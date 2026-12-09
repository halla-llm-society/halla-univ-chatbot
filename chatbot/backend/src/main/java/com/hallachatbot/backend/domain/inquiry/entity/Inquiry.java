package com.hallachatbot.backend.domain.inquiry.entity;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * <b>챗봇 문의사항 엔티티</b>
 *
 * <ul>
 * <li><b>DB:</b> MongoDB</li>
 * <li><b>컬렉션:</b> {@code inquiry-stg} / {@code inquiry-prod}</li>
 * <li><b>보관 기간:</b> {@code created_at} 기준 90일 뒤 TTL 인덱스로 자동 삭제
 * ({@link com.hallachatbot.backend.domain.inquiry.config.InquiryTtlIndexInitializer})</li>
 * </ul>
 */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Document(collection = "inquiry${app.mongodb-suffix}")
public class Inquiry {

	@Id
	private String id;

	/**
	 * 문의 유형 코드 (answer_error, system_error, suggestion, etc)
	 */
	private String type;

	private String title;

	private String content;

	/**
	 * 첨부 이미지 (base64). 문의와 함께 90일 뒤 삭제됨
	 */
	private List<Attachment> attachments;

	/**
	 * 사용자가 문의를 작성할 때 선택한 챗봇 언어 (KOR, ENG ...)
	 */
	private String language;

	@CreatedDate
	@Field("created_at")
	private LocalDateTime createdAt;

	@Getter
	@NoArgsConstructor(access = AccessLevel.PROTECTED)
	public static class Attachment {

		private String name;

		@Field("content_type")
		private String contentType;

		private long size;

		/**
		 * base64 인코딩된 파일 데이터 (data URL 접두사 제외)
		 */
		private String data;

		public Attachment(String name, String contentType, long size, String data) {
			this.name = name;
			this.contentType = contentType;
			this.size = size;
			this.data = data;
		}
	}

	@Builder
	private Inquiry(String type, String title, String content, List<Attachment> attachments, String language) {
		this.type = type;
		this.title = title;
		this.content = content;
		this.attachments = attachments;
		this.language = language;
	}
}
