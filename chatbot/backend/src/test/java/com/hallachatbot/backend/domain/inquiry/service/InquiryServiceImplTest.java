package com.hallachatbot.backend.domain.inquiry.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import java.util.Base64;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.AdditionalAnswers;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.hallachatbot.backend.domain.inquiry.dto.request.InquiryRequest;
import com.hallachatbot.backend.domain.inquiry.dto.request.InquiryRequest.AttachmentRequest;
import com.hallachatbot.backend.domain.inquiry.entity.Inquiry;
import com.hallachatbot.backend.domain.inquiry.repository.InquiryRepository;

@ExtendWith(MockitoExtension.class)
class InquiryServiceImplTest {

	private static final String PNG_BASE64 =
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

	@InjectMocks
	private InquiryServiceImpl inquiryService;

	@Mock
	private InquiryRepository inquiryRepository;

	private Inquiry captureSaved() {
		ArgumentCaptor<Inquiry> captor = ArgumentCaptor.forClass(Inquiry.class);
		verify(inquiryRepository).save(captor.capture());
		return captor.getValue();
	}

	@Test
	@DisplayName("문의 등록 시 앞뒤 공백을 지운 제목/내용과 첨부 이미지가 저장되어야 한다")
	void submitInquiry_Success() {
		// given
		given(inquiryRepository.save(any(Inquiry.class))).willAnswer(AdditionalAnswers.returnsFirstArg());
		InquiryRequest request = new InquiryRequest(
			"system_error",
			"  답변이 끊겨요  ",
			"\n긴 질문을 하면 답변이 중간에 끊깁니다.\n",
			List.of(new AttachmentRequest("error.png", "image/png", PNG_BASE64)),
			"ENG"
		);

		// when
		inquiryService.submitInquiry(request);

		// then
		Inquiry saved = captureSaved();
		assertThat(saved.getType()).isEqualTo("system_error");
		assertThat(saved.getTitle()).isEqualTo("답변이 끊겨요");
		assertThat(saved.getContent()).isEqualTo("긴 질문을 하면 답변이 중간에 끊깁니다.");
		assertThat(saved.getLanguage()).isEqualTo("ENG");

		assertThat(saved.getAttachments()).hasSize(1);
		Inquiry.Attachment attachment = saved.getAttachments().get(0);
		assertThat(attachment.getName()).isEqualTo("error.png");
		assertThat(attachment.getContentType()).isEqualTo("image/png");
		assertThat(attachment.getSize()).isEqualTo(Base64.getDecoder().decode(PNG_BASE64).length);
		assertThat(attachment.getData()).isEqualTo(PNG_BASE64);
	}

	@Test
	@DisplayName("첨부 이미지와 언어가 없으면 빈 첨부 목록과 기본 언어(KOR)로 저장되어야 한다")
	void submitInquiry_Success_Defaults() {
		// given
		given(inquiryRepository.save(any(Inquiry.class))).willAnswer(AdditionalAnswers.returnsFirstArg());
		InquiryRequest request = new InquiryRequest("etc", "제목", "내용", null, null);

		// when
		inquiryService.submitInquiry(request);

		// then
		Inquiry saved = captureSaved();
		assertThat(saved.getAttachments()).isEmpty();
		assertThat(saved.getLanguage()).isEqualTo("KOR");
	}

	@Test
	@DisplayName("첨부 이미지가 올바른 base64가 아니면 저장하지 않고 IllegalArgumentException을 던진다")
	void submitInquiry_Fail_InvalidBase64() {
		// given
		InquiryRequest request = new InquiryRequest("etc", "제목", "내용",
			List.of(new AttachmentRequest("broken.png", "image/png", "이건-base64가-아님!")), "KOR");

		// when & then
		assertThatThrownBy(() -> inquiryService.submitInquiry(request))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessageContaining("올바르지 않습니다");
		verify(inquiryRepository, never()).save(any(Inquiry.class));
	}

	@Test
	@DisplayName("첨부 이미지가 2MB를 넘으면 저장하지 않고 IllegalArgumentException을 던진다")
	void submitInquiry_Fail_AttachmentTooLarge() {
		// given
		byte[] tooLarge = new byte[(int)InquiryRequest.MAX_ATTACHMENT_BYTES + 1];
		InquiryRequest request = new InquiryRequest("etc", "제목", "내용",
			List.of(new AttachmentRequest("big.png", "image/png", Base64.getEncoder().encodeToString(tooLarge))),
			"KOR");

		// when & then
		assertThatThrownBy(() -> inquiryService.submitInquiry(request))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessageContaining("2MB");
		verify(inquiryRepository, never()).save(any(Inquiry.class));
	}
}
