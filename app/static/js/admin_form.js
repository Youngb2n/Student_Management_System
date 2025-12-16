// app/static/js/admin_form.js

function closestMatch(el, selector) {
  while (el && el !== document) {
    if (el.matches && el.matches(selector)) return el;
    el = el.parentNode;
  }
  return null;
}
/* ============================
   커스텀 드롭다운 (공통)
   ============================ */

function closeAllDropdowns() {
  document.querySelectorAll(".custom-dropdown-menu.is-open").forEach(m => {
  m.classList.remove("is-open");
  });
}

function openDropdown(menuEl, triggerBtn) {
  closeAllDropdowns();
  if (!menuEl) return;
  menuEl.style.removeProperty('display');
  menuEl.classList.add("is-open");
  const labelEl = triggerBtn.querySelector(".custom-dropdown-label");
  const currentText = (labelEl?.textContent || "").trim();

  const opts = menuEl.querySelectorAll(".custom-dropdown-option");
  if (!opts.length) return;

  let matched = null;
  opts.forEach(o => {
    o.classList.remove("highlight");
    if (o.getAttribute("data-value") === currentText) {
      matched = o;
    }
  });
  if (!matched) matched = opts[0];
  if (matched) {
    matched.classList.add("highlight");
    matched.scrollIntoView({ block: "nearest" });
  }
}

// 기존 함수 교체
// 드롭다운 옵션 클릭 시 값 반영 + 닫기 (래퍼 기준 탐색)
export function selectOptionAndClose(optionEl) {
  if (!optionEl) return;
  const menu = optionEl.closest('.custom-dropdown-menu');
  if (!menu) return;

  const wrapper = menu.closest('.custom-dropdown-wrapper');
  if (!wrapper) { menu.classList.remove('is-open'); return; }
  const hidden  = wrapper.querySelector('input[type="hidden"]');
  const trigger = wrapper.querySelector('.custom-dropdown-trigger');
  const labelEl = trigger ? trigger.querySelector('.custom-dropdown-label') : null;

  const val  = optionEl.getAttribute('data-value') ?? '';
  const text = (optionEl.textContent || '').trim();

  if (hidden)  hidden.value = val;
  if (labelEl) labelEl.textContent = text;

   menu.classList.remove('is-open');
}


export function initCustomDropdowns(scope) {
  const root = scope || document;

  root.querySelectorAll(".custom-dropdown-trigger").forEach(btn => {
    if (btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";

    btn.addEventListener("click", ev => {
      ev.stopPropagation();
      ev.stopImmediatePropagation();
      ev.preventDefault();
      const wrapper = btn.closest('.custom-dropdown-wrapper');
      const menu = wrapper ? wrapper.querySelector('.custom-dropdown-menu') : null;
      if (!menu) return;
      if (menu.classList.contains('is-open')) menu.classList.remove('is-open');
      else openDropdown(menu, btn);

    });
  });

  root.querySelectorAll(".custom-dropdown-menu").forEach(menu => {
    menu.querySelectorAll(".custom-dropdown-option").forEach(opt => {
      if (opt.dataset.bound === "1") return;
      opt.dataset.bound = "1";
      opt.addEventListener("click", () => selectOptionAndClose(opt));
    });
  });

  if (!document.__dropdownGlobalBound) {
    document.__dropdownGlobalBound = true;
    document.addEventListener("click", (e) => {
      if (e.target && e.target.closest(".custom-dropdown-wrapper")) return;
      closeAllDropdowns();
    }, { capture: true });
  }
}

// 키보드 네비(드롭다운 open 상태에서 ↑↓Enter...)
document.addEventListener("keydown", e => {
  const menu = document.querySelector(".custom-dropdown-menu.is-open");
  if (!menu) return;
  const opts = Array.from(menu.querySelectorAll(".custom-dropdown-option"));
  if (!opts.length) return;

  // 선택
  if (e.key === "Enter") {
    const highlighted = menu.querySelector(".custom-dropdown-option.highlight");
    if (highlighted) {
      selectOptionAndClose(highlighted);
      e.preventDefault();
    }
    return;
  }

  // 위/아래 이동
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    let idx = opts.findIndex(o => o.classList.contains("highlight"));
    if (idx === -1) idx = 0;
    if (e.key === "ArrowDown") {
      idx = Math.min(idx + 1, opts.length - 1);
    } else {
      idx = Math.max(idx - 1, 0);
    }
    opts.forEach(o => o.classList.remove("highlight"));
    const newOpt = opts[idx];
    newOpt.classList.add("highlight");
    newOpt.scrollIntoView({ block: "nearest" });
    e.preventDefault();
    return;
  }

  // ESC
  if (e.key === "Escape") {
    closeAllDropdowns();
    return;
  }
});

// ===== show/hide 블록 유틸 (재직자 전형, 휴학이력 등) =====
const isEditMode = document.querySelector("form.admin-form")?.dataset.editMode === "1";
export function syncConditionalBlocks() {
  const admissionSel = document.getElementById("admission_type");
  const admissionType = admissionSel?.value || "";
  const admissionText = admissionSel?.options[admissionSel.selectedIndex]?.text || "";

  const leaveFlag = document.getElementById("leave_of_absence")?.value || "N";

  // ----------------------------
  // 재직자 전형 블록 토글
  // ----------------------------
  const employedBlock = document.getElementById("employed_block");
  const isEmployed = admissionType.includes("재직") || admissionText.includes("재직");

  if (employedBlock) {
    employedBlock.style.display = isEmployed ? "block" : "none";

    const workplaceInput = employedBlock.querySelector('input[name="workplace"]');
    const certPathInput  = employedBlock.querySelector('input[name="health_insurance_certificate"]');

    if (isEmployed) {
      if (workplaceInput) workplaceInput.disabled = false;
      if (certPathInput)  certPathInput.disabled  = false;
    } else {
      if (workplaceInput) {
        workplaceInput.value = "";
        workplaceInput.disabled = true;
      }
      if (certPathInput) {
        certPathInput.value = "";
        certPathInput.disabled = true;
      }
    }
  }

  // ----------------------------
  // 휴학 이력 블록 토글
  // ----------------------------
  const leaveBlock     = document.getElementById("leave_block");
  const rowsContainer  = document.getElementById("leave_rows_container");

  if (leaveBlock) {
    const isLeave =
      leaveFlag === "Y" ||
      leaveFlag === "휴학" ||
      (typeof leaveFlag === "string" && leaveFlag.toUpperCase() === "LEAVE");

    // ----------------------------
    // Y일 경우 NEW row 재생성
    // ----------------------------
    if (isLeave) {
      if (rowsContainer) {
        // 기존 NEW row 제거
        rowsContainer.querySelectorAll(".leave-history-row").forEach(r => r.remove());

        // NEW row 1개 생성
        addLeaveRow(new Date().getFullYear());
      }
    }

    // 블록 표시/숨기기
    leaveBlock.style.display = isLeave ? "block" : "none";

    // 입력 비활성화/활성화
    const yearInputs = leaveBlock.querySelectorAll('input[name="leave_year"]');
    const semSelects = leaveBlock.querySelectorAll('select[name="leave_semester"]');

    if (!isLeave) {
      yearInputs.forEach(i => i.disabled = true);
      semSelects.forEach(s => s.disabled = true);
    } else {
      yearInputs.forEach(i => i.disabled = false);
      semSelects.forEach(s => s.disabled = false);

      // NEW row가 여러 개 생기지 않도록 보정
      if (rowsContainer) {
        const newRows = rowsContainer.querySelectorAll(".leave-new-row");
        if (newRows.length > 1) {
          newRows.forEach((row, idx) => {
            if (idx > 0) row.remove();
          });
        }
      }
    }
  }
}

// ===== 휴학 이력 row 추가 (템플릿 구조와 100% 맞춘 버전) =====
let leaveRowIdx = 1;

export function addLeaveRow(currentYear) {
  const container = document.getElementById("leave_rows_container");
  if (!container) return;

  const idx = leaveRowIdx++;

  const wrapper = document.createElement("div");
  wrapper.className = "leave-history-row leave-new-row";  // ← 템플릿과 동일하게 수정

  wrapper.innerHTML = `
    <div class="field inline-mini">
      <label class="field-label">휴학년도</label>
      <div class="custom-dropdown-wrapper">
        <button type="button"
                class="custom-dropdown-trigger"
                data-target="leave_year_dropdown_${idx}">
          <span class="custom-dropdown-label">${currentYear}</span>
          <span class="custom-dropdown-arrow">▼</span>
        </button>

        <div class="custom-dropdown-menu" id="leave_year_dropdown_${idx}">
          ${Array.from({ length: 101 }, (_, i) => 2000 + i)
            .map(y => `<div class="custom-dropdown-option" data-value="${y}">${y}</div>`)
            .join("")}
        </div>

        <input type="hidden"
               name="leave_year"
               value="${currentYear}">
      </div>
    </div>

    <div class="field inline-mini">
      <label class="field-label">휴학학기</label>
      <select class="input-control" name="leave_semester">
        <option value="1학기">1학기</option>
        <option value="2학기">2학기</option>
        <option value="여름계절">여름계절</option>
        <option value="겨울계절">겨울계절</option>
      </select>
    </div>

    <button type="button"
            class="btn-leave-remove btn-ghost-danger">
      🗑 삭제
    </button>
  `;

  container.appendChild(wrapper);
  initCustomDropdowns(wrapper);
}


// ===== 삭제 로직 (기존 구조 그대로 유지하되 NEW row만 삭제 가능) =====
export function bindLeaveRows(currentYear) {
  const addBtn = document.getElementById("btn_leave_add");
  const rowsContainer = document.getElementById("leave_rows_container");

  if (addBtn && !addBtn.dataset.bound) {
    addBtn.dataset.bound = "1";
    addBtn.addEventListener("click", () => addLeaveRow(currentYear));
  }

  if (rowsContainer && !rowsContainer.dataset.bound) {
    rowsContainer.dataset.bound = "1";
    rowsContainer.addEventListener("click", e => {
      if (e.target.classList.contains("btn-leave-remove")) {
        
        // 기존 이력 row (existing)는 삭제 안됨
        const row = e.target.closest(".leave-history-row");
        if (!row) return;

        if (!row.classList.contains("leave-new-row")) return;

        // NEW row가 여러개일 때만 삭제 허용
        const newRows = rowsContainer.querySelectorAll(".leave-new-row");
        if (newRows.length > 1) {
          row.remove();
        }
      }
    });
  }
}


/* ============================
   교육과정 이수조건 행 추가/삭제
   ============================ */
export function initCurriculumRequirements() {
  const container = document.getElementById("requirements_container");
  if (!container) return;

  const addBtn = document.getElementById("btn_requirement_add");
  if (addBtn && !addBtn.dataset.progAddBound) {
    addBtn.dataset.progAddBound = "1";
    addBtn.addEventListener("click", () => {
      const firstCard = container.querySelector(".requirement-card");
      if (!firstCard) return;

      const clone = firstCard.cloneNode(true);
      clone.querySelectorAll("input").forEach(i => (i.value = ""));
      if (!isEditMode) {
        clone.querySelectorAll("select").forEach(s => (s.selectedIndex = 0));
      }
      const anchor = addBtn.closest(".form-actions") || addBtn;
      container.insertBefore(clone, anchor);
      // container.insertBefore(clone, addBtn);
    });
  }

  if (!container.dataset.bound) {
    container.dataset.bound = "1";
    container.addEventListener("click", e => {
      const btn = closestMatch(e.target, ".btn-requirement-remove");
      if (!btn) return;
      const allCards = container.querySelectorAll(".requirement-card");
      if (allCards.length <= 1) return;
      const card = closestMatch(btn, ".requirement-card");
      if (card) card.remove();
    });
  }
}

// ===== 필수 유효성 검사 등 페이지별에서 호출할 수 있는 헬퍼 =====
export function hasSpace(str) {
  return (/\s/).test(str || "");
}
export function isValidDateYYYYMMDD(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;

  const year = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  const day = parseInt(m[3], 10);

  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12)   return false;
  if (day   < 1 || day   > 31)   return false;
  return true;
}

export function bindRequirementSkipToggle() {
  const checkbox = document.getElementById("skip_requirements_checkbox");
  const container = document.getElementById("requirements_container");
  if (!checkbox || !container) return;

  checkbox.addEventListener("change", () => {
    const disabled = checkbox.checked;

    // UI 숨김 및 disable 처리
    container.style.display = disabled ? "none" : "block";
    container.querySelectorAll("input, select, button").forEach(el => {
      el.disabled = disabled;
    });
  });
}



// 휴학 이력 중복 검사: 제출 시만 사용
export function hasDuplicateLeaveHistory() {
  const rows = document.querySelectorAll("#leave_rows_container .leave-history-row");
  const seen = new Set();

  for (const row of rows) {
    const yearInput = row.querySelector('input[name="leave_year"]');
    const semSelect = row.querySelector('select[name="leave_semester"]');

    if (!yearInput || !semSelect) continue;

    const yearVal = (yearInput.value || "").trim();
    const semVal  = (semSelect.value || "").trim();
    if (!yearVal || !semVal) continue;

    const key = `${yearVal}::${semVal}`;
    if (seen.has(key)) {
        return {
          dup: true,
          year: yearVal,
          sem: semVal,
        };
    }
    seen.add(key);
  }

  return { dup: false };
}


// reset 버튼 눌렀을 때 UI 상태 초기화
export function resetFormStateToDefault(currentYear) {
  // 재직자 전형 블록 닫기
  const employedBlock = document.getElementById("employed_block");
  if (employedBlock) {
    employedBlock.style.display = "none";
  }

  // 휴학 블록 닫기
  const leaveBlock = document.getElementById("leave_block");
  if (leaveBlock) {
    leaveBlock.style.display = "none";
  }

  // 휴학 이력 행 초기화: 1행만 남기고 나머지 삭제 + 값 초기화
  const container = document.getElementById("leave_rows_container");
  if (container) {
    const rows = Array.from(container.querySelectorAll(".leave-history-row"));

    if (rows.length > 0) {
      const firstRow = rows[0];

      // 나머지 행은 제거
      rows.slice(1).forEach(r => r.remove());

      // 첫 행 연도 hidden 값 초기화
      const firstYearHidden = firstRow.querySelector('input[name="leave_year"]');
      if (firstYearHidden) {
        firstYearHidden.value = currentYear || "";
      }

      // 첫 행 드롭다운 라벨도 초기화
      const firstYearLabel = firstRow.querySelector(".custom-dropdown-label");
      if (firstYearLabel && currentYear) {
        firstYearLabel.textContent = currentYear;
      }

      // 첫 행 학기 select 초기화(첫 옵션)
      const firstSem = firstRow.querySelector('select[name="leave_semester"]');
      if (firstSem) {
        firstSem.selectedIndex = 0;
      }
    }
  }

  // 국적 기타입력칸 초기화/숨김
  const natSel   = document.getElementById("nationality_select");
  const natOther = document.getElementById("nationality_other");
  if (natSel && natOther) {
    if (natSel.value === "__OTHER__") {
      // reset 이후에도 브라우저가 "__OTHER__"를 기본으로 잡아놨다면 열어주고 비우기
      natOther.style.display = "inline-block";
      natOther.value = "";
    } else {
      natOther.style.display = "none";
      natOther.value = "";
    }
  }

  // 개인 이메일 도메인 기타입력칸 초기화/숨김
  const domSel   = document.getElementById("email_other_domain_select");
  const domOther = document.getElementById("email_other_domain_other");
  if (domSel && domOther) {
    // reset 이후엔 select 다시 보이게 만들고, 기타 입력칸은 숨긴다
    domSel.style.display = "inline-block";
    domOther.style.display = "none";
    domOther.value = "";
  }
}

const form = document.querySelector("form.admin-form");
if (form) {
  form.addEventListener("submit", () => {

    // ===== 기존 로직 (절대 삭제 X) =====
    const cards = form.querySelectorAll(".curriculum-map-card");
    cards.forEach(card => {
      const finalYearInput     = card.querySelector('input[name="final_year"]');
      const finalSemesterInput = card.querySelector('select[name="final_semester"]');

      if (finalYearInput && finalYearInput.value.trim() === "") {
        finalYearInput.disabled = true;
        if (finalSemesterInput) {
          finalSemesterInput.disabled = true;
        }
      } else {
        if (finalSemesterInput && finalSemesterInput.value.trim() === "") {
          finalSemesterInput.disabled = true;
        }
      }
    });

    // ===== 🔥 PATCH (이 한 블록만 추가) =====
    form
      .querySelectorAll('input[type="hidden"]')
      .forEach(h => {
        h.disabled = false;
      });
  });
}


export function initNationalityInlineSwap() {
  const sel = document.getElementById("nationality_select");
  const inline = document.getElementById("nationality_inline_input");
  if (!sel || !inline) return;
  function sync() {
    if (sel.value === "__OTHER__") {
      inline.style.display = "block";
      inline.required = true;
    } else {
      inline.style.display = "none";
      inline.required = false;
      inline.value = "";
    }
  }
  sel.addEventListener("change", sync);
  sync();
}

export function syncEmailDomain() {
  const sel   = document.getElementById("email_other_domain_select");
  const other = document.getElementById("email_other_domain_other");
  if (!sel || !other) return;

  if (sel.value === "__OTHER__") {
    other.style.display = "inline-block";  // 오른쪽 칸 보이기
    other.required = true;
  } else {
    other.style.display = "none";
    other.required = false;
    other.value = "";
  }
}


// =============================
//  프로그램 등록 & 이수조건 로딩
// =============================
// 프로그램 등록(학생-교육과정 매핑) 초기화
export function initProgramEnrollment(root, { requirementApi }) {
  const doc = root || document;
  const container = doc.getElementById("program_rows_container");
  if (!container) return;

  async function fetchRequirements(programId) {
    const url = `${requirementApi}?curriculum_program_id=${encodeURIComponent(programId)}`;
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`requirements fetch failed: ${res.status}`);
    const data = await res.json();
    return Array.isArray(data.items) ? data.items : [];
  }

  function showRequirementField(row, yes) {
    const field = row.querySelector(".requirement-select")?.closest(".field");
    const select = row.querySelector(".requirement-select");
    if (!field || !select) return;
    if (yes) {
      field.style.display = "";      // 보이기
      select.disabled = false;       // 활성화
    } else {
      field.style.display = "none";  // 숨기기
      select.disabled = true;        // 비활성화
      select.innerHTML = `<option value="">(교육과정을 먼저 선택)</option>`;
    }
  }

  // 이수조건 옵션 채우기 + 기존 값 유지
  async function fillRequirementOptions(row, programId) {
    const select = row.querySelector(".requirement-select");
    if (!select) return;

    // 🔹 지금 셀렉트에 들어있는 값(= 기존 requirement_id)을 먼저 기억
    const previous =
      select.dataset.current ||   // 혹시 템플릿에서 넣어줬다면 우선 사용
      select.value ||            // 없으면 현재 value 사용
      "";

    select.innerHTML = `<option value="">불러오는 중...</option>`;

    try {
      const items = await fetchRequirements(programId);
      if (!items.length) {
        select.innerHTML = `<option value="">등록된 이수조건이 없습니다</option>`;
        return;
      }

      // 옵션 채우기 (selected 속성은 일단 안 줌)
      const opts = ['<option value="">선택</option>']
        .concat(
          items.map(it =>
            `<option value="${it.id}">${it.requirement_code || it.id}</option>`
          )
        );
      select.innerHTML = opts.join("");

      // 🔹 기존 값이 있으면 다시 선택
      if (previous) {
        select.value = String(previous);
      }

      // 수정 모드에서는 선택 잠그기
      if (isEditMode) {
        select.disabled = true;
      }
    } catch (err) {
      console.error(err);
      select.innerHTML = `<option value="">불러오기 실패</option>`;
    }
  }



  function bindRow(row) {
    // 초깃값에 따라 이수조건 필드 표시 상태 정리
    const progSel = row.querySelector('select[name="curriculum_program_id"]');
    const reqSel  = row.querySelector('select[name="requirement_id"]');

    if (!progSel || !reqSel) return;

    // 기존 바인딩 중복 방지
    if (progSel.dataset.bound === "1") return;
    progSel.dataset.bound = "1";

    // 초기 표시 (프로그램이 이미 선택돼 있으면 이수조건 표시/로딩)
    if (progSel.value) {
      showRequirementField(row, true);
      fillRequirementOptions(row, progSel.value);
    } else {
      showRequirementField(row, false);
    }

    // 변경 시 로딩
    progSel.addEventListener("change", () => {
      const val = progSel.value;
      if (!val) {
        showRequirementField(row, false);
        return;
      }
      showRequirementField(row, true);
      fillRequirementOptions(row, val);
    });
  }

  // 초기 렌더된 행들 바인딩
  container.querySelectorAll(".program-row").forEach(bindRow);

  // 동적 추가된 행도 바인딩 (이벤트 위임)
  container.addEventListener("change", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLSelectElement)) return;
    if (t.name !== "curriculum_program_id") return;
    const row = t.closest(".program-row");
    if (!row) return;
    // 선택 시 즉시 처리 (이미 위 change 핸들러가 있지만,
    // 복제/주입 타이밍 케이스를 위해 한번 더 안전망)
    if (t.value) {
      showRequirementField(row, true);
      fillRequirementOptions(row, t.value);
    } else {
      showRequirementField(row, false);
    }
  });

  // "프로그램 추가" 버튼으로 새 행이 생기면 즉시 바인딩
  const addBtn = doc.getElementById("btn_program_add");
  container.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-program-remove");
    if (!btn) return;
    const row = btn.closest(".program-row");
    if (!row) return;
    // 최소 1개 남기고 삭제
    if (container.querySelectorAll(".program-row").length > 1) {
      row.remove();
    }
  });
  if (addBtn && !addBtn.dataset.bound) {
    addBtn.dataset.bound = "1";
    addBtn.addEventListener("click", () => {
      // 기존 첫 행을 템플릿처럼 복제한다는 가정
      const first = container.querySelector(".program-row");
      if (!first) return;
      const clone = first.cloneNode(true);

      // 값 초기화
      clone.querySelectorAll("select,input").forEach(el => {
        if (!isEditMode) {
          if (el.name === "curriculum_program_id") el.value = "";
          if (el.name === "requirement_id") el.value = "";
        }
        // 시작학기/종료학기는 수정 가능하므로 reset 가능
        if (el.name === "enroll_start_year") el.value = "";
        if (el.name === "enroll_start_semester") el.value = "";
        if (el.name === "enroll_end_year") el.value = "";
        if (el.name === "enroll_end_semester") el.value = "";
      });
      
      // ★★★ ID 재번호: _menu_0 → _menu_{idx}
      const nextIdx = (() => {
        let m = -1;
        container.querySelectorAll(".program-row").forEach(r => {
          const v = parseInt(r.dataset.index || "-1", 10);
          if (!Number.isNaN(v)) m = Math.max(m, v);
        });
        return m + 1;
      })();

      // 메뉴 ID와 data-target 동기화
      const pairs = [
        ["enroll_start_year_menu_", `enroll_start_year_menu_${nextIdx}`],
        ["enroll_start_sem_menu_",  `enroll_start_sem_menu_${nextIdx}`],
        ["enroll_end_year_menu_",   `enroll_end_year_menu_${nextIdx}`],
        ["enroll_end_sem_menu_",    `enroll_end_sem_menu_${nextIdx}`],
      ];

      pairs.forEach(([prefix, newid]) => {
        const menu = clone.querySelector(`[id^="${prefix}"]`);
        if (menu) menu.id = newid;
        const btn  = clone.querySelector(`.custom-dropdown-trigger[data-target^="${prefix}"]`);
        if (btn) btn.setAttribute("data-target", newid);
      });

      clone.dataset.index = String(nextIdx);


      // 이수조건 필드 초기 상태 숨김
      const reqField = clone.querySelector(".requirement-select")?.closest(".field");
      if (reqField) reqField.style.display = "none";
      const reqSel = clone.querySelector(".requirement-select");
      if (reqSel) { reqSel.disabled = true; reqSel.innerHTML = `<option value="">(교육과정을 먼저 선택)</option>`; }

      container.appendChild(clone);
      bindRow(clone);

      // ★★★ 새 행 드롭다운 재바인딩 + 트리거 안전장치
      initCustomDropdowns(clone);

      // 시작학기 기본값(레이블/hidden) 주입
      const year = new Date().getFullYear();
      const semVal = "{{ option_map['semester_simple'][0].value if option_map['semester_simple'] else '1학기' }}";
      const semLabel = "{{ option_map['semester_simple'][0].label if option_map['semester_simple'] else '1학기' }}";
      const sy = clone.querySelector('input[name="enroll_start_year"]');
      const ss = clone.querySelector('input[name="enroll_start_semester"]');
      if (sy && !sy.value) sy.value = String(year);
      if (ss && !ss.value) ss.value = semVal;

      clone.querySelector('.custom-dropdown-trigger[data-target^="enroll_start_year_menu_"] .custom-dropdown-label')
        ?.replaceChildren(document.createTextNode(String(year)));

      clone.querySelector('.custom-dropdown-trigger[data-target^="enroll_start_sem_menu_"] .custom-dropdown-label')
        ?.replaceChildren(document.createTextNode(semLabel));
    });
  }
}
