    /*-----------------------------
    県データ定義
    -----------------------------*/
const kinkiPrefs = {
    shiga: "滋賀県",
    kyoto: "京都府",
    osaka: "大阪府",
    hyogo: "兵庫県",
    nara: "奈良県",
    wakayama: "和歌山県",
    mie: "三重県",
};

const kinkiFacts = {
    shiga: "滋賀県は日本最大の湖『琵琶湖』がある！（大津市）",
    kyoto: "京都は金閣寺・清水寺など世界的観光地が多い！（京都市）",
    osaka: "大阪はUSJが有名！たこ焼きの本場！（大阪市）",
    hyogo: "兵庫には世界最長の吊橋『明石海峡大橋』がある！（神戸市）",
    nara: "奈良は大仏と鹿で有名！歴史がいっぱい！（奈良市）",
    wakayama: "和歌山にはパンダがいるアドベンチャーワールドがある！（和歌山市）",
    mie: "三重県には伊勢神宮があり、志摩スペイン村も人気だよ！",
};

const prefectKeywords = {
    shiga: ["琵琶湖", "湖", "大津", "滋賀"],
    kyoto: ["京都", "金閣寺", "清水寺", "祇園", "寺", "観光"],
    osaka: ["大阪", "USJ", "ユニバーサル", "たこ焼き", "通天閣", "大阪城"],
    hyogo: ["兵庫", "神戸", "明石海峡大橋", "淡路", "有馬温泉"],
    nara: ["奈良", "大仏", "鹿", "東大寺", "法隆寺"],
    wakayama: ["和歌山", "白浜", "パンダ", "アドベンチャーワールド", "みかん"],
    mie: ["三重", "伊勢神宮", "伊勢", "志摩", "スペイン村", "松阪牛"],
};

const kinkiIds = Object.keys(kinkiPrefs);

    /*-----------------------------
    DOM要素取得
    -----------------------------*/
const titleScreen = document.getElementById("title-screen");
const gameScreen = document.getElementById("game-screen");

const startBtn = document.getElementById("start-btn");
const micBtn = document.getElementById("mic-btn");

const playerHandText = document.getElementById("player-hand");
const enemyHandText = document.getElementById("enemy-hand");
const resultText = document.getElementById("result");
const listeningStatus = document.getElementById("listening-status");

const countWinText = document.getElementById("count-win");
const countLoseText = document.getElementById("count-lose");
const countDrawText = document.getElementById("count-draw");
const countTotalText = document.getElementById("count-total");

const prefInfoBox = document.getElementById("pref-info");
const prefInfoTitle = document.getElementById("info-title");
const prefInfoText = document.getElementById("info-text");

const targetPrefText = document.getElementById("target-pref");

const memoModal = document.getElementById("memo-modal");
const memoTitle = document.getElementById("memo-title");
const memoModeLabel = document.getElementById("memo-mode-label");
const memoEditArea = document.getElementById("memo-edit-area");
const memoViewArea = document.getElementById("memo-view-area");
const memo1Input = document.getElementById("memo-1");
const memo2Input = document.getElementById("memo-2");
const memo3Input = document.getElementById("memo-3");
const memoSaveBtn = document.getElementById("memo-save-btn");
const memoCloseBtn = document.getElementById("memo-close-btn");
const memoList = document.getElementById("memo-list");
const memoResultMessage = document.getElementById("memo-result-message");

const confettiContainer = document.getElementById("confetti-container");
const congratsBanner = document.getElementById("congrats-banner");

    /*-----------------------------
    ゲーム状態保存
    -----------------------------*/
const STORAGE_KEY = "kinkiMemoGameState";
let prefectState = {};

function initState() {
    kinkiIds.forEach(id => {
        prefectState[id] = {
            color: "default",   // default / red / blue
            cleared: false,     // blueのみtrue
            memos: []
        };
    });
}

function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
        initState();
        return;
    }
    try {
        prefectState = JSON.parse(saved);
    } catch {
        initState();
    }
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefectState));
}

function applyStateToMap() {
    kinkiIds.forEach(id => {
        const rect = document.getElementById(id);
        const st = prefectState[id];

        if (st.color === "default") rect.setAttribute("fill", "#dddddd");
        else if (st.color === "red") rect.setAttribute("fill", "red");
        else if (st.color === "blue") rect.setAttribute("fill", "#4e91ff");
    });
}

    /*-----------------------------
    ゲーム開始処理
    -----------------------------*/
startBtn.addEventListener("click", () => {
    titleScreen.classList.remove("active");
    gameScreen.classList.add("active");
    pickKinkiTarget();
    applyStateToMap();
});

loadState();
applyStateToMap();

    /*-----------------------------
    ターゲット抽選（default だけ）
    -----------------------------*/
let currentKinki = null;

function pickKinkiTarget() {
    const remaining = kinkiIds.filter(id => prefectState[id].color === "default");

    if (remaining.length === 0) {
        checkAllCleared();
        return;
    }

    currentKinki = remaining[Math.floor(Math.random() * remaining.length)];
    targetPrefText.textContent = kinkiPrefs[currentKinki];
    prefInfoBox.style.display = "none";
}

    /*-----------------------------
    じゃんけん & 音声認識
    -----------------------------*/
const hands = ["グー", "チョキ", "パー"];

function judge(p, e) {
    if (p === e) return "draw";
    if (
        (p === "グー" && e === "チョキ") ||
        (p === "チョキ" && e === "パー") ||
        (p === "パー" && e === "グー")
    ) return "win";
    return "lose";
}

let countWin = 0;
let countLose = 0;
let countDraw = 0;
let countTotal = 0;

function updateCounters() {
    countWinText.textContent = countWin;
    countLoseText.textContent = countLose;
    countDrawText.textContent = countDraw;
    countTotalText.textContent = countTotal;
}

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = new SpeechRecognition();
recognition.lang = "ja-JP";

micBtn.addEventListener("click", () => {
    listeningStatus.style.display = "inline-block";
    recognition.start();
});

recognition.onresult = (event) => {
    listeningStatus.style.display = "none";

    const text = event.results[0][0].transcript;
    const player = toHand(text);
    playerHandText.textContent = player;

    const enemy = hands[Math.floor(Math.random() * 3)];
    enemyHandText.textContent = enemy;

    const result = judge(player, enemy);

    resultText.className = "result-badge";

    if (result === "win") {
        countWin++;
        resultText.textContent = "勝ち！";
        resultText.classList.add("result-win");

        prefectState[currentKinki].color = "blue";
        prefectState[currentKinki].cleared = true;
        saveState();
        applyStateToMap();
        showInfo(currentKinki);

    } else if (result === "lose") {
        countLose++;
        resultText.textContent = "負け…";
        resultText.classList.add("result-lose");

        prefectState[currentKinki].color = "red";
        prefectState[currentKinki].cleared = false;
        saveState();
        applyStateToMap();
        showInfo(currentKinki);

    } else {
        countDraw++;
        resultText.textContent = "あいこ";
        resultText.classList.add("result-draw");
    }

    countTotal++;
    updateCounters();
    checkAllCleared();

    if (result !== "draw") pickKinkiTarget();
};

function toHand(text) {
    //   if (text.includes("グー") || text.includes("ぐー")) return "グー";
    //   if (text.includes("チョキ") || text.includes("ちょき")) return "チョキ";
    //   if (text.includes("パー") || text.includes("ぱー")) return "パー";
    //   return "グー";

    const t = text.trim();

    // ひらがな対策
    const hira = t.replace(/ー/g, ""); // “ちょきー” など伸ばし棒削除

    // --- チョキ判定（優先度高） ---
    if (
        t.includes("チョ") ||
        t.includes("ちょ") ||
        t.includes("チキ") ||
        t.includes("チョキ") ||
        hira.includes("ちょき") ||
        hira.includes("ちょき") ||
        t.includes("貯") ||        // 音声で「貯金」と誤認識されやすい
        t.includes("直") ||
        t.includes("ちょーき") ||
        t.includes("ちょっき") ||
        t.includes("チョッ")
    ) return "チョキ";

    // --- グー判定 ---
    if (
        t.includes("グー") ||
        t.includes("ぐー") ||
        t.includes("ぐう") ||
        t.includes("グ")     // 単独「グ」だけ言われるケースも
    ) return "グー";

    // --- パー判定 ---
    if (
        t.includes("パー") ||
        t.includes("ぱー") ||
        t.includes("ぱあ") ||
        t.includes("パア") ||
        t.includes("ぱわ") ||
        t.includes("はー") ||
        t.includes("ハー") ||
        t.includes("あー") ||
        t.includes("アー") ||
        t.includes("ぱ") ||
        t.includes("パ")
    ) return "パー";

    // --- 何も拾えない場合の保険 ---
    return "グー";


}

    /*-----------------------------
    豆知識
    -----------------------------*/
function showInfo(id) {
    prefInfoTitle.textContent = kinkiPrefs[id];
    prefInfoText.textContent = kinkiFacts[id];
    prefInfoBox.style.display = "block";
}

    /*-----------------------------
    メモ機能
    -----------------------------*/
let currentMemoPrefId = null;

kinkiIds.forEach(id => {
    document.getElementById(id).addEventListener("click", () => openMemo(id));
});

function openMemo(prefId) {
    currentMemoPrefId = prefId;
    const st = prefectState[prefId];

    memoTitle.textContent = `${kinkiPrefs[prefId]} のメモ`;
    memoResultMessage.textContent = "";

    if (st.cleared) {
        memoModeLabel.textContent = "▶ この県は青になったよ。メモを見てみよう。";
        memoEditArea.style.display = "none";
        memoViewArea.style.display = "block";

        memoList.innerHTML = "";
        if (st.memos.length === 0) {
            const li = document.createElement("li");
            li.textContent = "メモはありません。";
            memoList.appendChild(li);
        } else {
            st.memos.forEach(m => {
                const li = document.createElement("li");
                li.textContent = m;
                memoList.appendChild(li);
            });
        }
    } else {
        memoModeLabel.textContent = "▶ 赤い県はメモを書いて青に戻そう！";
        memoEditArea.style.display = "block";
        memoViewArea.style.display = "none";

        memo1Input.value = st.memos[0] || "";
        memo2Input.value = st.memos[1] || "";
        memo3Input.value = st.memos[2] || "";
    }

    memoModal.classList.add("show");
}

memoCloseBtn.addEventListener("click", () => memoModal.classList.remove("show"));

memoSaveBtn.addEventListener("click", () => {
    const id = currentMemoPrefId;

    const memos = [
        memo1Input.value.trim(),
        memo2Input.value.trim(),
        memo3Input.value.trim()
    ].filter(m => m !== "");

    prefectState[id].memos = memos;
    saveState();

    if (evaluateMemos(id, memos)) {
        prefectState[id].color = "blue";
        prefectState[id].cleared = true;
        saveState();
        applyStateToMap();

        memoResultMessage.textContent = "青に戻りました！";
        memoResultMessage.style.color = "#0062ff";

        memoEditArea.style.display = "none";
        memoViewArea.style.display = "block";

        memoList.innerHTML = "";
        memos.forEach(m => {
            const li = document.createElement("li");
            li.textContent = m;
            memoList.appendChild(li);
        });

        checkAllCleared();
    } else {
        memoResultMessage.textContent = "もう少し！キーワード2つ以上で青に戻るよ！";
        memoResultMessage.style.color = "#ff0033";
    }
});

function evaluateMemos(id, memos) {
    const keywords = prefectKeywords[id];
    let hit = 0;

    memos.forEach(m => {
        if (keywords.some(kw => m.includes(kw))) hit++;
    });

    return hit >= 2;
}

    /*----------------------------
    Congratulations
    -----------------------------*/
let confettiStarted = false;

function checkAllCleared() {
    const allBlue = kinkiIds.every(id => prefectState[id].cleared);

    if (allBlue) startConfetti();
}

function startConfetti() {
    if (confettiStarted) return;
    confettiStarted = true;

    document.body.classList.add("celebrate");

    for (let i = 0; i < 80; i++) {
        const conf = document.createElement("div");
        conf.className = "confetti-piece";
        conf.style.left = Math.random() * 100 + "vw";
        conf.style.animationDelay = Math.random() * 3 + "s";
        conf.style.animationDuration = 4 + Math.random() * 3 + "s";
        confettiContainer.appendChild(conf);
    }

    document.getElementById("reset-btn").style.display = "block";
}

    /*----------------------------
    リセット
    -----------------------------*/
function resetGame() {
    // 履歴削除
    localStorage.removeItem(STORAGE_KEY);

    // 初期化
    initState();
    saveState();
    applyStateToMap();

    // カウンター初期化
    countWin = 0;
    countLose = 0;
    countDraw = 0;
    countTotal = 0;
    updateCounters();

    // 演出リセット
    confettiStarted = false;
    document.body.classList.remove("celebrate");
    confettiContainer.innerHTML = "";

    // ボタン非表示
    document.getElementById("reset-btn").style.display = "none";

    pickKinkiTarget();
}

    /*----------------------------
    HTML読み込み後にイベント登録
    -----------------------------*/
window.addEventListener("DOMContentLoaded", () => {
    const resetBtn = document.getElementById("reset-btn");
    resetBtn.addEventListener("click", resetGame);
});

