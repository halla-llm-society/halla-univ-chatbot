// 문의사항 확인 페이지
// src/pages/InquiryList.jsx
//
// 챗봇 "문의하기"로 들어온 문의를 보여줍니다.
// 문의는 MongoDB에 저장된 지 3개월(90일)이 지나면 자동 삭제됩니다.

import { useState, useEffect } from 'react';
import { FaTimes, FaPaperclip } from 'react-icons/fa';
import { getInquiries, getInquiryDetail } from '../services/inquiry';
import styles from './styles/InquiryList.module.css';

const ITEMS_PER_PAGE = 20;

const TYPE_TABS = [
  { value: 'all', label: '전체' },
  { value: 'answer_error', label: '챗봇 답변 오류' },
  { value: 'system_error', label: '시스템 오류' },
  { value: 'suggestion', label: '기능 제안' },
  { value: 'etc', label: '기타 문의' },
];

const formatDateTime = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('ko-KR', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
};

const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('ko-KR') : '-');

const daysLeft = (iso) => {
  if (!iso) return null;
  return Math.max(0, Math.ceil((new Date(iso) - Date.now()) / (1000 * 60 * 60 * 24)));
};

const formatSize = (bytes) => (bytes >= 1024 * 1024
  ? `${(bytes / 1024 / 1024).toFixed(1)}MB`
  : `${Math.max(1, Math.round(bytes / 1024))}KB`);


const InquiryDetailModal = ({ inquiryId, onClose }) => {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getInquiryDetail(inquiryId)
      .then(setDetail)
      .catch((err) => setError(err.response?.status === 404
        ? '보관 기간(3개월)이 지나 삭제된 문의입니다.'
        : '문의를 불러오지 못했습니다.'));
  }, [inquiryId]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeButton} onClick={onClose} aria-label="닫기">
          <FaTimes />
        </button>

        {error && <p className={styles.message}>{error}</p>}
        {!error && !detail && <p className={styles.message}>불러오는 중...</p>}

        {detail && (
          <>
            <span className={`${styles.badge} ${styles[detail.type] || ''}`}>{detail.typeLabel}</span>
            <h2 className={styles.modalTitle}>{detail.title}</h2>

            <dl className={styles.meta}>
              <dt>등록일</dt><dd>{formatDateTime(detail.createdAt)}</dd>
              <dt>삭제 예정</dt><dd>{formatDate(detail.expiresAt)} (D-{daysLeft(detail.expiresAt)})</dd>
              <dt>챗봇 언어</dt><dd>{detail.language || '-'}</dd>
            </dl>

            <p className={styles.modalContent}>{detail.content}</p>

            {detail.attachments.length > 0 && (
              <div className={styles.attachments}>
                <h3>첨부 이미지 ({detail.attachments.length})</h3>
                {detail.attachments.map((a, i) => {
                  const src = `data:${a.contentType};base64,${a.data}`;
                  return (
                    <figure key={i} className={styles.attachment}>
                      <a href={src} download={a.name}>
                        <img src={src} alt={a.name} />
                      </a>
                      <figcaption>{a.name} · {formatSize(a.size)}</figcaption>
                    </figure>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};


const InquiryList = () => {
  const [type, setType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [typeCounts, setTypeCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getInquiries({ page, cnt: ITEMS_PER_PAGE, type, search: query });
        setRows(res.data || []);
        setTotalCount(res.totalCount || 0);
        setTotalPages(res.totalPages || 0);
        setTypeCounts(res.typeCounts || {});
      } catch (err) {
        console.error('문의사항을 가져오는 데 실패했습니다:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [page, type, query]);

  const allCount = Object.values(typeCounts).reduce((sum, n) => sum + n, 0);

  const handleTab = (value) => {
    setType(value);
    setPage(1);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setQuery(searchTerm.trim());
    setPage(1);
  };

  return (
    <section className={styles.pageContainer}>
      <div className={styles.contentWrapper}>
        <header className={styles.pageHeader}>
          <h1>문의사항 확인</h1>
          <p className={styles.retentionNote}>문의는 등록 후 3개월(90일)이 지나면 자동으로 삭제됩니다.</p>
        </header>

        <div className={styles.toolbar}>
          <div className={styles.tabs}>
            {TYPE_TABS.map((tab) => (
              <button
                key={tab.value}
                className={type === tab.value ? styles.activeTab : styles.tab}
                onClick={() => handleTab(tab.value)}
              >
                {tab.label}
                <span className={styles.tabCount}>
                  {tab.value === 'all' ? allCount : (typeCounts[tab.value] || 0)}
                </span>
              </button>
            ))}
          </div>

          <form className={styles.searchForm} onSubmit={handleSearch}>
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="제목 또는 내용 검색"
            />
            <button type="submit">검색</button>
          </form>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>등록일</th>
                <th>유형</th>
                <th>제목</th>
                <th>내용</th>
                <th>첨부</th>
                <th>삭제 예정</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} className={styles.emptyCell}>불러오는 중...</td></tr>
              )}
              {!loading && error && (
                <tr><td colSpan={6} className={styles.emptyCell}>문의사항을 불러오지 못했습니다.</td></tr>
              )}
              {!loading && !error && rows.length === 0 && (
                <tr><td colSpan={6} className={styles.emptyCell}>접수된 문의가 없습니다.</td></tr>
              )}
              {!loading && !error && rows.map((row) => (
                <tr key={row.id} onClick={() => setSelectedId(row.id)} className={styles.clickableRow}>
                  <td>{formatDateTime(row.createdAt)}</td>
                  <td><span className={`${styles.badge} ${styles[row.type] || ''}`}>{row.typeLabel}</span></td>
                  <td className={styles.ellipsis}>{row.title}</td>
                  <td className={styles.ellipsis}>{row.content}</td>
                  <td>{row.attachmentCount > 0 ? <><FaPaperclip /> {row.attachmentCount}</> : '-'}</td>
                  <td>D-{daysLeft(row.expiresAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={styles.footer}>
          <span>총 {totalCount}건</span>
          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>이전</button>
              <span>{page} / {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>다음</button>
            </div>
          )}
        </div>
      </div>

      {selectedId && (
        <InquiryDetailModal inquiryId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </section>
  );
};

export default InquiryList;
