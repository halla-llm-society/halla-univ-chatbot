import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { PiRobotBold } from "react-icons/pi"; // 로봇 아이콘
import { FaGithub } from "react-icons/fa"; // 깃허브 아이콘
import { FaBlogger } from "react-icons/fa6"; // 블로그 아이콘
import { IoDocumentTextOutline } from "react-icons/io5"; //API 명세서 아이콘

import { PiGithubLogoFill } from "react-icons/pi";


import styles from '../styles/Sidemenu.module.css';


// isExpanded와 onToggle 함수를 props로 받음
const Sidemenu = ({ isExpanded, onToggle, curEnv }) => {

    // 마우스 호버 상태를 관리하는 새로운 state
    const [isHovered, setIsHovered] = useState(false);

    // 메뉴가 '접혀있을 때만' 호버 효과를 활성화하는 함수
    const handleMouseEnter = () => {
        if (!isExpanded) {
        setIsHovered(true);
        }
    };

    // 마우스가 컴포넌트 영역 밖으로 나갔을 때 실행될 함수
    const handleMouseLeave = () => {
        setIsHovered(false);
    };

    // 최종적으로 메뉴를 펼칠지 결정함
    // '고정' 상태이거나 '호버' 상태이면 true
    const shouldExpand = isExpanded || isHovered;

    // curEnv 값에 따라 챗봇 URL 동적 결정
    const chatbotUrl = curEnv === 'prod' 
      ? 'https://halla-chatbot.com' 
      : 'https://halla-chatbot.com/stg/';

  return (

    <aside 
        className={`${styles.sidebar} ${shouldExpand ? styles.expanded : styles.collapsed}`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
    >

    {/* 메뉴 토글 버튼 */}
      <div className={styles.toggleButtonContainer}>
        <button onClick={onToggle} className={styles.toggleButton}>
            {/* 햄버거 버튼: 3개의 줄로 구성 */}
            <div className={`${styles.hamburger} ${shouldExpand ? styles.open : ''}`}>
                <div className={styles.bar}></div>
                <div className={styles.bar}></div>
                <div className={styles.bar}></div>
            </div>
        </button>
      </div>
      
      {/* 메뉴 리스트 */}
      <nav className={styles.nav}>
        <ul>
          {/* 윗쪽 그룹 */}
          <li>
            <a 
              href={chatbotUrl} 
              target="_blank"           // 새 탭에서 열기
              rel="noopener noreferrer" // 보안 설정
            >
              <PiRobotBold className={styles.icon} />
              <span className={styles.text}>챗봇으로 가기</span>
            </a>
          </li>

          {/* 구분선 */}
          <li className={styles.divider}></li>

          {/* 아래 그룹 */}
          <li>
            <NavLink to="/" className={({isActive}) => isActive ? styles.active : ''}>
              <span className={styles.text}>사용자 질의 데이터 테이블</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/statistics" className={({isActive}) => isActive ? styles.active : ''}>
              <span className={styles.text}>사용자 설문조사 통계 확인</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/traffic" className={({isActive}) => isActive ? styles.active : ''}>
              <span className={styles.text}>트래픽 조회</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/cost" className={({isActive}) => isActive ? styles.active : ''}>
              <span className={styles.text}>사용 비용 조회</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/inquiries" className={({isActive}) => isActive ? styles.active : ''}>
              <span className={styles.text}>문의사항 확인</span>
            </NavLink>
          </li>
        </ul>
      </nav>

      <div className={styles.sidebarFooter}>
        <a href="https://github.com/halla-llm-society/halla-univ-chatbot" target="_blank" rel="noopener noreferrer" className={styles.footerLink}>
          <FaGithub className={styles.footerIcon} />
          <span className={styles.footerText}>GitHub</span>
        </a>
        <a href="/blog" target="_blank" rel="noopener noreferrer" className={styles.footerLink}>
          <FaBlogger className={styles.footerIcon} />
          <span className={styles.footerText}>Blog</span>
        </a>
        <a href="https://clever-smash-243.notion.site/halla-univ-chatbot-API-28af5c37f4e080c8a06eef90daa4c438" target="_blank" rel="noopener noreferrer" className={styles.footerLink}>
          <IoDocumentTextOutline className={styles.footerIcon} />
          <span className={styles.footerText}>API</span>
        </a>
      </div>

    </aside>
  );
};

export default Sidemenu;