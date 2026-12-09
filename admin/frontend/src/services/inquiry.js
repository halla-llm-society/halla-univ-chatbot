// src/services/inquiry.js

import apiClient from './apiClient';

/**
 * 문의사항 목록
 * @param {object} params - { page, cnt, type, search }
 */
export const getInquiries = async (params) => {
  const response = await apiClient.get('/api/inquiries', { params });
  return response.data;
};

/**
 * 문의사항 상세 (첨부 이미지 포함)
 * @param {string} id
 */
export const getInquiryDetail = async (id) => {
  const response = await apiClient.get(`/api/inquiries/${id}`);
  return response.data;
};
