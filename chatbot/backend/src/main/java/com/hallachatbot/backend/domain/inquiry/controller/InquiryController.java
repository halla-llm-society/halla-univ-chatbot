package com.hallachatbot.backend.domain.inquiry.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hallachatbot.backend.domain.inquiry.dto.request.InquiryRequest;
import com.hallachatbot.backend.domain.inquiry.service.InquiryService;
import com.hallachatbot.backend.global.errorcode.GlobalErrorCode;
import com.hallachatbot.backend.global.response.Response;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * <b>문의사항 API 컨트롤러</b>
 *
 * <p>
 *     챗봇 화면의 "문의하기"에서 작성한 문의를 접수. 저장된 문의는 관리자 페이지에서 조회하며 90일 뒤 자동 삭제됨
 * </p>
 */
@Slf4j
@Tag(name = "Inquiry", description = "문의사항 API")
@RestController
@RequestMapping("/api/inquiry")
@RequiredArgsConstructor
public class InquiryController {

	private final InquiryService inquiryServiceImpl;

	/**
	 * <b>문의사항 등록</b>
	 *
	 * @param request 문의 내용이 담긴 요청 바디 {@link InquiryRequest}
	 */
	@Operation(summary = "문의사항 등록", description = "문의 유형, 제목, 내용, 첨부 이미지를 저장 (90일 보관)")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "문의 등록 성공"),
		@ApiResponse(responseCode = "400", description = "INVALID_INPUT_VALUE"),
		@ApiResponse(responseCode = "500", description = "INTERNAL_SERVER_ERROR | DATABASE_ERROR")
	})
	@PostMapping
	public Response<Void> submitInquiry(@RequestBody @Valid InquiryRequest request) {
		inquiryServiceImpl.submitInquiry(request);
		return Response.success();
	}

	/**
	 * 첨부 이미지 디코딩/크기 검사 실패는 500이 아니라 400으로 응답
	 */
	@ExceptionHandler(IllegalArgumentException.class)
	public ResponseEntity<Response<Void>> handleInvalidAttachment(IllegalArgumentException exception) {
		log.warn("[Inquiry] 잘못된 첨부 이미지: {}", exception.getMessage());
		return ResponseEntity
			.status(GlobalErrorCode.INVALID_INPUT_VALUE.getStatus())
			.body(Response.fail(GlobalErrorCode.INVALID_INPUT_VALUE));
	}
}
