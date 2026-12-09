package com.hallachatbot.backend.domain.inquiry.dto.request;

import java.util.Base64;
import java.util.List;

import com.hallachatbot.backend.domain.inquiry.entity.Inquiry;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * <b>챗봇 문의사항 등록 요청 DTO</b>
 */
@Schema(description = "챗봇 문의사항 등록 요청 데이터")
public record InquiryRequest(

	@Schema(description = "문의 유형", allowableValues = {"answer_error", "system_error", "suggestion", "etc"})
	@NotNull(message = "문의 유형은 필수입니다.")
	@Pattern(regexp = "^(answer_error|system_error|suggestion|etc)$", message = "올바르지 않은 문의 유형입니다.")
	String type,

	@Schema(description = "문의 제목", maxLength = 100)
	@NotBlank(message = "제목은 필수입니다.")
	@Size(max = 100, message = "제목은 100자를 초과할 수 없습니다.")
	String title,

	@Schema(description = "문의 내용", maxLength = 2000)
	@NotBlank(message = "내용은 필수입니다.")
	@Size(max = 2000, message = "내용은 2000자를 초과할 수 없습니다.")
	String content,

	@Schema(description = "첨부 이미지 (최대 3개, 각 2MB 이하)")
	@Size(max = 3, message = "첨부 이미지는 최대 3개까지 가능합니다.")
	List<@Valid AttachmentRequest> attachments,

	@Schema(description = "챗봇 언어", example = "KOR")
	@Pattern(regexp = "^[A-Z]{3}$", message = "올바르지 않은 언어 코드입니다.")
	String language
) {

	/** 첨부 이미지 1개당 최대 크기 (디코딩 후 바이트) */
	public static final long MAX_ATTACHMENT_BYTES = 2L * 1024 * 1024;

	@Schema(description = "첨부 이미지")
	public record AttachmentRequest(

		@NotBlank
		@Size(max = 200)
		String name,

		@NotNull
		@Pattern(regexp = "^image/(png|jpeg|gif|webp)$", message = "이미지(png, jpg, gif, webp)만 첨부할 수 있습니다.")
		String contentType,

		@Schema(description = "base64 데이터 (data URL 접두사 제외)")
		@NotBlank
		// base64는 원본보다 약 4/3 커지므로 2MB 이미지 기준 여유를 둔 길이 제한
		@Size(max = 2_900_000, message = "첨부 이미지는 2MB 이하만 가능합니다.")
		String data
	) {
		Inquiry.Attachment toEntity() {
			byte[] decoded;
			try {
				decoded = Base64.getDecoder().decode(data);
			} catch (IllegalArgumentException exception) {
				throw new IllegalArgumentException("첨부 이미지 데이터가 올바르지 않습니다.");
			}
			if (decoded.length > MAX_ATTACHMENT_BYTES) {
				throw new IllegalArgumentException("첨부 이미지는 2MB 이하만 가능합니다.");
			}
			return new Inquiry.Attachment(name, contentType, decoded.length, data);
		}
	}

	public Inquiry toEntity() {
		List<Inquiry.Attachment> files = attachments == null
			? List.of()
			: attachments.stream().map(AttachmentRequest::toEntity).toList();

		return Inquiry.builder()
			.type(type)
			.title(title.trim())
			.content(content.trim())
			.attachments(files)
			.language(language == null ? "KOR" : language)
			.build();
	}
}
