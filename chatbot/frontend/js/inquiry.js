// 문의하기 (문의 작성 → 서버 저장 → 등록 완료)
// POST {baseURL}/api/inquiry 로 보내면 백엔드가 MongoDB에 저장하고, 90일 뒤 자동 삭제됩니다.
// 저장된 문의는 관리자 페이지의 "문의사항 확인" 메뉴에서 볼 수 있습니다.

// 문의 유형 코드 (백엔드 InquiryRequest.type 과 같아야 함)
const INQUIRY_TYPE_CODES = ["answer_error", "system_error", "suggestion", "etc"];

// 첨부 이미지 제한 (백엔드 검증과 같게 유지)
const INQUIRY_MAX_FILES = 3;
const INQUIRY_MAX_FILE_BYTES = 2 * 1024 * 1024;
const INQUIRY_IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

const inquiryDict = {
    "KOR": {
        helpText: "도움이 더 필요하신가요?",
        helpBtn: "문의하기",
        writeTitle: "문의 작성",
        writeDesc: "챗봇 이용 중 발생한 오류나 불편한 사항을 남겨주세요.",
        type: "문의 유형",
        types: ["챗봇 답변 오류", "시스템 오류", "기능 제안", "기타 문의"],
        title: "제목",
        titlePh: "문의 제목을 입력해 주세요.",
        content: "문의 내용",
        contentPh: "문의 내용을 자세히 입력해 주세요.",
        attach: "이미지 첨부",
        attachBtn: "이미지 첨부",
        attachDesc: "오류 화면 등을 첨부할 수 있습니다. (최대 3장, 장당 2MB)",
        remove: "삭제",
        privacy: "불필요한 개인정보는 입력하거나 첨부하지 않도록 주의해 주세요.",
        required: "* 표시는 필수 입력 항목입니다.",
        cancel: "취소",
        submit: "문의 등록",
        sending: "등록 중...",
        emptyAlert: "제목과 내용을 입력해 주세요.",
        tooManyFiles: "이미지는 최대 3장까지 첨부할 수 있습니다.",
        badFile: "2MB 이하의 이미지(png, jpg, gif, webp)만 첨부할 수 있습니다.",
        sendFail: "문의를 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        doneTitle: "문의 등록 완료",
        doneHeading: "문의 작성이 완료되었습니다",
        doneDesc: "소중한 의견을 남겨주셔서 감사합니다.",
        processTitle: "문의 처리 안내",
        process: "문의 등록 → 담당자 확인 → 검토",
        processDesc: "보내주신 의견은 챗봇 서비스 개선에 활용될 수 있습니다.",
        retention: "문의 내용은 3개월 동안 보관된 뒤 자동으로 삭제됩니다.",
        back: "챗봇으로 돌아가기",
        locale: "ko-KR"
    },
    "ENG": {
        helpText: "Need more help?",
        helpBtn: "Contact us",
        writeTitle: "New inquiry",
        writeDesc: "Tell us about any errors or problems you had while using the chatbot.",
        type: "Inquiry type",
        types: ["Wrong chatbot answer", "System error", "Feature suggestion", "Other"],
        title: "Title",
        titlePh: "Enter a title.",
        content: "Details",
        contentPh: "Describe your inquiry in detail.",
        attach: "Images",
        attachBtn: "Attach images",
        attachDesc: "You can attach a screenshot of the error. (up to 3, 2MB each)",
        remove: "Remove",
        privacy: "Please do not enter or attach unnecessary personal information.",
        required: "* Required fields.",
        cancel: "Cancel",
        submit: "Submit",
        sending: "Submitting...",
        emptyAlert: "Please enter a title and details.",
        tooManyFiles: "You can attach up to 3 images.",
        badFile: "Only images (png, jpg, gif, webp) up to 2MB can be attached.",
        sendFail: "Your inquiry could not be submitted. Please try again later.",
        doneTitle: "Inquiry submitted",
        doneHeading: "Your inquiry has been submitted",
        doneDesc: "Thank you for your feedback.",
        processTitle: "What happens next",
        process: "Submitted → Checked by staff → Reviewed",
        processDesc: "Your feedback may be used to improve the chatbot.",
        retention: "Inquiries are kept for 3 months and then deleted automatically.",
        back: "Back to chatbot",
        locale: "en-US"
    }
};

// 한국어 외 언어는 번역 전까지 영어로 표시
const inquiryText = () => inquiryDict[language] || inquiryDict["ENG"];

let inquiryFiles = [];        // { file, url }
let inquiryPanel = null;


// 패널 열기/닫기
const openInquiryPanel = () => {
    renderInquiryWrite();
    inquiryPanel.classList.add("open");
}

const closeInquiryPanel = () => {
    inquiryPanel.classList.remove("open");
    clearInquiryFiles();
}

const clearInquiryFiles = () => {
    inquiryFiles.forEach(f => URL.revokeObjectURL(f.url));
    inquiryFiles = [];
}


const inquiryHeader = (title) => `
    <div class="inquiry-header">
        <button type="button" class="inquiry-back" aria-label="back"><i class="ri-arrow-left-s-line"></i></button>
        <strong>${title}</strong>
    </div>`;


// File → base64 (data URL 접두사 제외)
const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
});


// 서버로 문의 전송
const sendInquiry = async (inquiry) => {
    const attachments = await Promise.all(inquiryFiles.map(async ({ file }) => ({
        name: file.name,
        contentType: file.type,
        data: await fileToBase64(file)
    })));

    const res = await fetch(`${window.baseURL}/api/inquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...inquiry, attachments, language })
    });

    if (!res.ok) throw new Error(`inquiry failed: ${res.status}`);
}


// 문의 작성 화면
const renderInquiryWrite = () => {
    const t = inquiryText();

    inquiryPanel.innerHTML = `
        ${inquiryHeader(t.writeTitle)}
        <form class="inquiry-body" id="inquiry-form" novalidate>
            <p class="inquiry-desc">${t.writeDesc}</p>

            <label for="inquiry-type">${t.type} *</label>
            <select id="inquiry-type">
                ${t.types.map((label, i) => `<option value="${INQUIRY_TYPE_CODES[i]}">${label}</option>`).join("")}
            </select>

            <label for="inquiry-title">${t.title} *</label>
            <input id="inquiry-title" maxlength="100" placeholder="${t.titlePh}" />

            <label for="inquiry-content">${t.content} *</label>
            <textarea id="inquiry-content" maxlength="2000" placeholder="${t.contentPh}"></textarea>

            <label>${t.attach}</label>
            <label class="inquiry-upload">
                <span><i class="ri-image-add-line"></i> ${t.attachBtn}</span>
                <small>${t.attachDesc}</small>
                <input type="file" id="inquiry-file" accept="${INQUIRY_IMAGE_TYPES.join(",")}" multiple />
            </label>
            <div id="inquiry-file-list"></div>

            <p class="inquiry-desc">${t.privacy}</p>
            <p class="inquiry-desc">${t.required}</p>

            <div class="inquiry-actions">
                <button type="button" class="inquiry-cancel">${t.cancel}</button>
                <button type="submit" class="inquiry-primary">${t.submit}</button>
            </div>
        </form>`;

    inquiryPanel.querySelector(".inquiry-back").addEventListener("click", closeInquiryPanel);
    inquiryPanel.querySelector(".inquiry-cancel").addEventListener("click", closeInquiryPanel);

    inquiryPanel.querySelector("#inquiry-file").addEventListener("change", (e) => {
        const added = Array.from(e.target.files);
        e.target.value = "";

        const valid = added.filter(f => INQUIRY_IMAGE_TYPES.includes(f.type) && f.size <= INQUIRY_MAX_FILE_BYTES);
        if (valid.length < added.length) alert(t.badFile);

        const room = INQUIRY_MAX_FILES - inquiryFiles.length;
        if (valid.length > room) alert(t.tooManyFiles);

        valid.slice(0, Math.max(room, 0)).forEach(file => {
            inquiryFiles.push({ file, url: URL.createObjectURL(file) });
        });
        renderInquiryFiles();
    });

    const form = inquiryPanel.querySelector("#inquiry-form");
    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const title = document.getElementById("inquiry-title").value.trim();
        const content = document.getElementById("inquiry-content").value.trim();

        if (!title || !content) {
            alert(t.emptyAlert);
            return;
        }

        const typeSelect = document.getElementById("inquiry-type");
        const inquiry = { type: typeSelect.value, title, content };

        const submitBtn = form.querySelector(".inquiry-primary");
        submitBtn.disabled = true;
        submitBtn.textContent = t.sending;

        try {
            await sendInquiry(inquiry);
        } catch (err) {
            console.error(err);
            alert(t.sendFail);
            submitBtn.disabled = false;
            submitBtn.textContent = t.submit;
            return;
        }

        clearInquiryFiles();
        renderInquiryComplete({
            typeLabel: typeSelect.options[typeSelect.selectedIndex].text,
            title,
            date: new Date().toLocaleDateString(t.locale)
        });
    });

    renderInquiryFiles();
}


// 첨부 이미지 목록
const renderInquiryFiles = () => {
    const t = inquiryText();
    const list = document.getElementById("inquiry-file-list");
    if (!list) return;

    list.innerHTML = inquiryFiles.map((f, i) => `
        <div class="inquiry-file">
            <div class="inquiry-file-header">
                <small><i class="ri-attachment-2"></i> ${escapeHTML(f.file.name)}</small>
                <button type="button" data-index="${i}" aria-label="${t.remove}">×</button>
            </div>
            <img src="${f.url}" alt="" />
        </div>`).join("");

    list.querySelectorAll("button[data-index]").forEach(btn => {
        btn.addEventListener("click", () => {
            const [removed] = inquiryFiles.splice(Number(btn.dataset.index), 1);
            URL.revokeObjectURL(removed.url);
            renderInquiryFiles();
        });
    });
}


// 등록 완료 화면
const renderInquiryComplete = (inquiry) => {
    const t = inquiryText();

    inquiryPanel.innerHTML = `
        ${inquiryHeader(t.doneTitle)}
        <div class="inquiry-body inquiry-complete">
            <div class="inquiry-success"><i class="ri-check-line"></i></div>
            <h2>${t.doneHeading}</h2>
            <p class="inquiry-desc">${t.doneDesc}</p>

            <div class="inquiry-card">
                <small>${t.type} · ${escapeHTML(inquiry.typeLabel)}</small>
                <strong>${escapeHTML(inquiry.title)}</strong>
                <small>${inquiry.date}</small>
            </div>

            <div class="inquiry-process">
                <strong>${t.processTitle}</strong>
                <p>${t.process}</p>
                <small>${t.processDesc}</small>
            </div>

            <p class="inquiry-desc">${t.retention}</p>

            <button type="button" class="inquiry-primary inquiry-done">${t.back}</button>
        </div>`;

    inquiryPanel.querySelector(".inquiry-back").addEventListener("click", closeInquiryPanel);
    inquiryPanel.querySelector(".inquiry-done").addEventListener("click", closeInquiryPanel);
}


// "도움이 더 필요하신가요? 문의하기" 문구 (언어 변경 시에도 호출)
const setInquiryHelpText = () => {
    const t = inquiryText();
    document.getElementById("inquiry-help-text").textContent = t.helpText;
    document.getElementById("inquiry-open-btn").innerHTML = `${t.helpBtn} <i class="ri-arrow-right-s-line"></i>`;
}


const setInquiry = () => {
    inquiryPanel = document.getElementById("inquiry-panel");
    setInquiryHelpText();
    document.getElementById("inquiry-open-btn").addEventListener("click", openInquiryPanel);
}
