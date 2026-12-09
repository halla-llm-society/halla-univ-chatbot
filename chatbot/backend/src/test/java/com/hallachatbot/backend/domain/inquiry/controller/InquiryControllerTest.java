package com.hallachatbot.backend.domain.inquiry.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.willDoNothing;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hallachatbot.backend.domain.inquiry.dto.request.InquiryRequest;
import com.hallachatbot.backend.domain.inquiry.dto.request.InquiryRequest.AttachmentRequest;
import com.hallachatbot.backend.domain.inquiry.service.InquiryService;

@WebMvcTest(InquiryController.class)
class InquiryControllerTest {

	private static final String URL = "/api/inquiry";
	private static final String PNG_BASE64 =
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@MockitoBean
	private InquiryService inquiryService;

	private static AttachmentRequest png(String name) {
		return new AttachmentRequest(name, "image/png", PNG_BASE64);
	}

	private static InquiryRequest request(String type, String title, String content, List<AttachmentRequest> files) {
		return new InquiryRequest(type, title, content, files, "KOR");
	}

	private void expectBadRequest(InquiryRequest invalidRequest) throws Exception {
		mockMvc.perform(post(URL)
				.contentType(MediaType.APPLICATION_JSON)
				.content(objectMapper.writeValueAsString(invalidRequest)))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.isSuccess").value(false));

		verify(inquiryService, never()).submitInquiry(any(InquiryRequest.class));
	}

	@Test
	@DisplayName("문의 등록 성공 - 유효한 데이터(첨부 이미지 포함)가 들어오면 200 OK를 반환한다")
	void submitInquiry_Success() throws Exception {
		// given
		InquiryRequest request = request("answer_error", "학식 메뉴가 달라요", "오늘 학식이 다르게 나옵니다.",
			List.of(png("error.png")));

		willDoNothing().given(inquiryService).submitInquiry(any(InquiryRequest.class));

		// when & then
		mockMvc.perform(post(URL)
				.contentType(MediaType.APPLICATION_JSON)
				.content(objectMapper.writeValueAsString(request)))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.isSuccess").value(true));

		verify(inquiryService).submitInquiry(any(InquiryRequest.class));
	}

	@Test
	@DisplayName("문의 등록 성공 - 첨부 이미지가 없어도 200 OK를 반환한다")
	void submitInquiry_Success_NoAttachments() throws Exception {
		// given
		InquiryRequest request = request("suggestion", "다크모드", "추가해 주세요", null);

		// when & then
		mockMvc.perform(post(URL)
				.contentType(MediaType.APPLICATION_JSON)
				.content(objectMapper.writeValueAsString(request)))
			.andExpect(status().isOk());
	}

	@Test
	@DisplayName("문의 등록 실패 - 정해지지 않은 문의 유형이면 400 Bad Request를 반환한다")
	void submitInquiry_Fail_InvalidType() throws Exception {
		expectBadRequest(request("hack", "제목", "내용", null));
	}

	@Test
	@DisplayName("문의 등록 실패 - 제목이 공백이면 400 Bad Request를 반환한다")
	void submitInquiry_Fail_BlankTitle() throws Exception {
		expectBadRequest(request("etc", "   ", "내용", null));
	}

	@Test
	@DisplayName("문의 등록 실패 - 내용이 2000자를 넘으면 400 Bad Request를 반환한다")
	void submitInquiry_Fail_ContentTooLong() throws Exception {
		expectBadRequest(request("etc", "제목", "가".repeat(2001), null));
	}

	@Test
	@DisplayName("문의 등록 실패 - 첨부 이미지가 3개를 넘으면 400 Bad Request를 반환한다")
	void submitInquiry_Fail_TooManyAttachments() throws Exception {
		expectBadRequest(request("etc", "제목", "내용",
			List.of(png("1.png"), png("2.png"), png("3.png"), png("4.png"))));
	}

	@Test
	@DisplayName("문의 등록 실패 - 이미지가 아닌 파일을 첨부하면 400 Bad Request를 반환한다")
	void submitInquiry_Fail_NotImage() throws Exception {
		expectBadRequest(request("etc", "제목", "내용",
			List.of(new AttachmentRequest("virus.exe", "application/octet-stream", PNG_BASE64))));
	}

	@Test
	@DisplayName("문의 등록 실패 - 첨부 이미지 검사에서 IllegalArgumentException이 나면 500이 아닌 400을 반환한다")
	void submitInquiry_Fail_InvalidAttachmentData() throws Exception {
		// given
		InquiryRequest request = request("etc", "제목", "내용", List.of(png("broken.png")));

		willThrow(new IllegalArgumentException("첨부 이미지 데이터가 올바르지 않습니다."))
			.given(inquiryService).submitInquiry(any(InquiryRequest.class));

		// when & then
		mockMvc.perform(post(URL)
				.contentType(MediaType.APPLICATION_JSON)
				.content(objectMapper.writeValueAsString(request)))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.isSuccess").value(false))
			.andExpect(jsonPath("$.errorCode").value("INVALID_INPUT_VALUE"));
	}
}
