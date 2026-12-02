
// מפתח לשמירת קוד הזמנה שהגיע בקישור, עד שהמשתמשת מתחברת
const PENDING_INVITE_KEY = "gatherlyPendingInvite";

const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const authSection = document.getElementById("authSection");
const eventsSection = document.getElementById("eventsSection");
const eventDetailsSection = document.getElementById("eventDetailsSection");

const message = document.getElementById("message");
const eventsList = document.getElementById("eventsList");
const eventsMessage = document.getElementById("eventsMessage");

const logoutButton = document.getElementById("logoutButton");

// מוגדר כאן (ולא ליד מסך הניהול) כי showEventsScreen משתמש בו כבר בטעינת הדף
const adminUsersButton = document.getElementById("adminUsersButton");

const eventDetailsMessage =
    document.getElementById("eventDetailsMessage");
// משתתפי האירוע
const eventMembersSection =
    document.getElementById("eventMembersSection");

const eventMembersMessage =
    document.getElementById("eventMembersMessage");

const eventMembersList =
    document.getElementById("eventMembersList");
const backToEventsButton =
    document.getElementById("backToEventsButton");

const itemsSection = document.getElementById("itemsSection");
const itemsList = document.getElementById("itemsList");
const itemsMessage = document.getElementById("itemsMessage");

// ניהול תקציב והוצאות
const budgetSection = document.getElementById("budgetSection");
const plannedBudget = document.getElementById("plannedBudget");
const totalExpenses = document.getElementById("totalExpenses");
const totalContributions = document.getElementById("totalContributions");
const cashBalance = document.getElementById("cashBalance");
const activeMembersCount = document.getElementById("activeMembersCount");
const sharePerParticipant = document.getElementById("sharePerParticipant");

const expenseItemId = document.getElementById("expenseItemId");

const addExpenseForm = document.getElementById("addExpenseForm");
const expenseDescription = document.getElementById("expenseDescription");
const expenseAmount = document.getElementById("expenseAmount");
const expensesList = document.getElementById("expensesList");
const expensesMessage = document.getElementById("expensesMessage");

const addContributionForm =
    document.getElementById("addContributionForm");

const contributionAmount =
    document.getElementById("contributionAmount");

const contributionsList =
    document.getElementById("contributionsList");

const contributionsMessage =
    document.getElementById("contributionsMessage");

// ניהול פריטים
const showAddItemButton =
    document.getElementById("showAddItemButton");

const addItemFormContainer =
    document.getElementById("addItemFormContainer");

const addItemForm =
    document.getElementById("addItemForm");

const cancelAddItemButton =
    document.getElementById("cancelAddItemButton");

// יצירת אירוע
const createEventButton =
    document.getElementById("createEventButton");

const createEventFormContainer =
    document.getElementById("createEventFormContainer");

const createEventForm =
    document.getElementById("createEventForm");

const cancelCreateEvent =
    document.getElementById("cancelCreateEvent");

let currentPage = 1;
const pageSize = 6;

// חיפוש וסינון ברשימת האירועים
const eventsSearchInput = document.getElementById("eventsSearchInput");
const clearEventsSearchButton = document.getElementById("clearEventsSearch");
const eventsFilterTabs = document.querySelectorAll(".events-filter-tab");

let currentSearch = "";
let currentTimeFilter = "all";
let searchDebounceTimer = null;

// מזהה לבקשה האחרונה - כדי שתשובה ישנה ואיטית לא תדרוס תוצאה חדשה
let eventsRequestId = 0;

let currentEventId = null;
let currentEventOrganizerId = null;


// ===============================
// הודעות
// ===============================

function showMessage(text, isError = false) {
    message.textContent = text;

    // הצבע נקבע ב-CSS לפי המחלקה
    message.classList.toggle("is-error", isError);
    message.classList.toggle("is-success", !isError);
}


// ===============================
// התחברות והרשמה
// ===============================

function showLogin() {
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");

    loginTab.classList.add("active");
    registerTab.classList.remove("active");

    message.textContent = "";
}

function showRegister() {
    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");

    registerTab.classList.add("active");
    loginTab.classList.remove("active");

    message.textContent = "";
}

loginTab.addEventListener("click", showLogin);
registerTab.addEventListener("click", showRegister);


// הרשמה

// הרשמה
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullName =
        document.getElementById("registerName").value.trim();

    const email =
        document.getElementById("registerEmail").value.trim();

    const password =
        document.getElementById("registerPassword").value;

    try {
        showMessage("יוצר חשבון...");

        // יצירת משתמש חדש
        const result = await registerUser(fullName, email, password);

        // קבלת פרטי ההתחברות מהשרת
        const token = result.token || result.Token;
        const user = result.user || result.User;

        if (!token || !user) {
            throw new Error("לא התקבלו פרטי התחברות מהשרת.");
        }

        // שמירת ההתחברות בדפדפן
        localStorage.setItem("gatherlyToken", token);
        localStorage.setItem("gatherlyUser", JSON.stringify(user));

        // איפוס טופס ההרשמה
        registerForm.reset();

        // כניסה אוטומטית לאתר
        await showEventsScreen();

    } catch (error) {
        showMessage(error.message, true);
    }
});


// התחברות
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email =
        document.getElementById("loginEmail").value.trim();

    const password =
        document.getElementById("loginPassword").value;

    try {
        showMessage("מתחבר...");

        const result = await loginUser(email, password);

        const token = result.token || result.Token;
        const user = result.user || result.User;

        if (!token) {
            throw new Error("לא התקבל אסימון התחברות מהשרת.");
        }

        localStorage.setItem("gatherlyToken", token);
        localStorage.setItem("gatherlyUser", JSON.stringify(user));

        loginForm.reset();

        await showEventsScreen();

    } catch (error) {
        showMessage(error.message, true);
    }
});


// ===============================
// מסך האירועים
// ===============================

async function showEventsScreen() {
    authSection.classList.add("hidden");
    document.getElementById("authLayout").classList.add("hidden");
    eventDetailsSection.classList.add("hidden");
    eventsSection.classList.remove("hidden");
    document.getElementById("adminUsersSection").classList.add("hidden");

    logoutButton.classList.remove("hidden");
    updateAdminButtonVisibility();

    const user = JSON.parse(
        localStorage.getItem("gatherlyUser") || "{}"
    );

    document.getElementById("welcomeMessage").textContent =
        `שלום ${user.fullName || user.FullName || ""}, איזה כיף שחזרת!`;

    currentPage = 1;

    // כניסה חדשה למסך - מתחילים בלי חיפוש ובלי סינון
    resetEventsSearchAndFilter();

    await loadEvents();

    // אם הגיעה דרך קישור הזמנה - מצטרפים עכשיו
    await handlePendingInvitation();
}


// טעינת אירועים
async function loadEvents() {
    const requestId = ++eventsRequestId;

    eventsList.innerHTML = "";
    eventsMessage.textContent = "טוען אירועים...";

    try {
        const result = await getMyEvents(
            currentPage,
            pageSize,
            currentSearch,
            currentTimeFilter
        );

        // הגיעה בינתיים בקשה חדשה יותר - מתעלמים מהתשובה הזו
        if (requestId !== eventsRequestId) {
            return;
        }

        const events = result.items || result.Items || [];

        const totalPages =
            result.totalPages ??
            result.TotalPages ??
            Math.ceil(
                (result.totalCount ?? result.TotalCount ?? 0) / pageSize
            );

        const totalCount =
            result.totalCount ?? result.TotalCount ?? events.length;

        const hasResults = totalCount > 0;

        // אין תוצאות – מסתירים את שורת העמודים ומשאירים רק את ההודעה
        document.getElementById("pageInfo")
            .closest(".pagination")
            .classList.toggle("hidden", !hasResults);

        eventsMessage.textContent = "";

        if (events.length === 0) {
            const isFiltered =
                currentSearch !== "" || currentTimeFilter !== "all";

            // הודעה שונה כשאין תוצאות בגלל חיפוש/סינון, לעומת אין אירועים בכלל
            if (isFiltered) {
                eventsMessage.textContent = "לא נמצאו אירועים התואמים לחיפוש";
            } else {
                eventsList.appendChild(createEventsEmptyState());
            }
        }

        // הסדר מגיע מהשרת: קרובים (מהקרוב לרחוק) ואחריהם שעברו (מהאחרון לישן)
        events.forEach(event => {
            eventsList.appendChild(createEventCard(event));
        });

        document.getElementById("pageInfo").textContent =
            `עמוד ${currentPage} מתוך ${totalPages}`;

        document.getElementById("previousPage").disabled =
            currentPage <= 1;

        document.getElementById("nextPage").disabled =
            currentPage >= totalPages;

    } catch (error) {
        if (requestId !== eventsRequestId) {
            return;
        }

        eventsMessage.textContent = error.message;

        if (error.message.includes("401")) {
            logout();
        }
    }
}


// =====================================
// כרטיס אירוע ברשימת "האירועים שלי"
// =====================================

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// כמה אירועים קדימה עדיין מציגים "עוד X ימים"
const UPCOMING_LABEL_MAX_DAYS = 30;

// חישוב מצב האירוע לפי ימים קלנדריים בשעון המקומי (לא לפי הפרש של 24 שעות)
// מחזיר { kind, label } או null אם אין תאריך תקין
// kind: "today" | "soon" | "future" | "past"
function getEventTimeStatus(date) {
    if (!date) {
        return null;
    }

    const eventDate = new Date(date);

    if (Number.isNaN(eventDate.getTime())) {
        return null;
    }

    const now = new Date();

    // חצות של יום האירוע ושל היום - כך שעה ביום לא משנה
    const eventDay = new Date(
        eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate()
    );
    const today = new Date(
        now.getFullYear(), now.getMonth(), now.getDate()
    );

    // Math.round מתקן ימים של 23/25 שעות במעבר שעון קיץ/חורף
    const daysAway = Math.round((eventDay - today) / MS_PER_DAY);

    if (daysAway < 0) {
        return { kind: "past", label: "התקיים" };
    }

    if (daysAway === 0) {
        return { kind: "today", label: "היום" };
    }

    if (daysAway === 1) {
        return { kind: "soon", label: "מחר" };
    }

    if (daysAway <= UPCOMING_LABEL_MAX_DAYS) {
        return { kind: "soon", label: `בעוד ${daysAway} ימים` };
    }

    // רחוק יותר - בלי תגית
    return { kind: "future", label: "" };
}

const eventDateTimeFormatter = new Intl.DateTimeFormat("he-IL", {
    weekday: "long",
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
});

// תאריך מלא, למשל: "יום רביעי, 9.12.2026 · 19:00"
function formatEventDateTime(date) {
    const eventDate = new Date(date);

    if (!date || Number.isNaN(eventDate.getTime())) {
        return "תאריך לא צוין";
    }

    // formatToParts - כדי לקבל תבנית קבועה, בלי תלות בסימני הפיסוק של הדפדפן
    const parts = {};

    eventDateTimeFormatter.formatToParts(eventDate).forEach(part => {
        parts[part.type] = part.value;
    });

    return `${parts.weekday}, ${parts.day}.${parts.month}.${parts.year}` +
        ` · ${parts.hour}:${parts.minute}`;
}

const eventCalendarFormatter = new Intl.DateTimeFormat("he-IL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
});

// חלקי התאריך לבלוק "דף לוח השנה" בכרטיס: 9 / דצמבר / יום רביעי / 19:00
// מחזיר null אם אין תאריך תקין
function getEventDateParts(date) {
    const eventDate = new Date(date);

    if (!date || Number.isNaN(eventDate.getTime())) {
        return null;
    }

    const parts = {};

    eventCalendarFormatter.formatToParts(eventDate).forEach(part => {
        parts[part.type] = part.value;
    });

    return {
        day: parts.day,
        month: parts.month,
        weekday: parts.weekday,
        time: `${parts.hour}:${parts.minute}`
    };
}

// יצירת אלמנט עם מחלקה וטקסט (תמיד textContent - בלי innerHTML)
function createTextElement(tagName, className, text) {
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
}

// בניית כרטיס אירוע אחד
function createEventCard(event) {
    const name = event.name || event.Name || "אירוע ללא שם";
    const eventDate = event.date || event.Date;
    const location = event.location || event.Location;
    const description = event.description || event.Description;
    const organizerName = event.organizerName || event.OrganizerName;
    const budget = event.budget ?? event.Budget;

    const timeStatus = getEventTimeStatus(eventDate);
    const dateParts = getEventDateParts(eventDate);

    // תפקיד מזוהה רק אם יש מזהה משתמשת ומזהה מארגנת
    const currentUserId = getCurrentUserId();
    const organizerId = Number(event.organizerId ?? event.OrganizerId);
    const canDetectRole =
        Number.isFinite(currentUserId) && Number.isFinite(organizerId);
    const isOrganizer = canDetectRole && currentUserId === organizerId;

    const card = document.createElement("article");
    card.className = "event-card";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");

    // צבעי בלוק התאריך והגוונים המושתקים נקבעים ב-CSS לפי data-status
    if (timeStatus) {
        card.dataset.status = timeStatus.kind;
    }

    // לקוראי מסך: שם, תאריך מלא ומצב (התוכן הפנימי לא מוקרא בנפרד)
    const ariaParts = [name, formatEventDateTime(eventDate)];

    if (timeStatus && timeStatus.label) {
        ariaParts.push(timeStatus.label);
    }

    if (isOrganizer) {
        ariaParts.push("את המארגנת");
    }

    card.setAttribute("aria-label", ariaParts.join(", "));

    // ----- פתיחת פרטי האירוע (עכבר ומקלדת) -----
    const openDetails = () => {
        const id = event.id ?? event.Id;
        showEventDetails(id);
    };

    card.addEventListener("click", openDetails);

    card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openDetails();
        }
    });

    // ----- בלוק תאריך בסגנון דף לוח שנה (בצד ימין ב-RTL) -----
    const dateBlock = document.createElement("div");
    dateBlock.className = "event-card-date";
    dateBlock.setAttribute("aria-hidden", "true");

    if (dateParts) {
        dateBlock.append(
            createTextElement("span", "event-card-day", dateParts.day),
            createTextElement("span", "event-card-month", dateParts.month),
            createTextElement("span", "event-card-weekday", dateParts.weekday)
        );
    } else {
        dateBlock.appendChild(
            createTextElement("span", "event-card-day", "—")
        );
    }

    // ----- התוכן -----
    const body = document.createElement("div");
    body.className = "event-card-body";

    // "מארגנת" - רק לאירועים שהמשתמשת מארגנת, בפינה העליונה
    if (isOrganizer) {
        body.appendChild(
            createTextElement("span", "event-card-role", "מארגנת")
        );
    }

    body.appendChild(createTextElement("h2", "event-card-title", name));

    // שורה משנית: "19:00 · בני ברק" (כל חלק רק אם קיים)
    const metaParts = [];

    if (dateParts) {
        metaParts.push(dateParts.time);
    }

    if (location) {
        metaParts.push(location);
    }

    if (metaParts.length > 0) {
        body.appendChild(createTextElement(
            "p", "event-card-meta", metaParts.join(" · ")
        ));
    }

    // משתתפת - מי הזמינה אותה
    if (canDetectRole && !isOrganizer && organizerName) {
        body.appendChild(createTextElement(
            "p", "event-card-invited", `בהזמנת ${organizerName}`
        ));
    }

    if (description) {
        body.appendChild(createTextElement(
            "p", "event-card-description", description
        ));
    }

    // ----- תחתית: מצב כטקסט צבעוני + תקציב -----
    const hasStatusText = Boolean(timeStatus && timeStatus.label);
    const hasBudget =
        budget != null && budget !== "" && !Number.isNaN(Number(budget));

    if (hasStatusText || hasBudget) {
        const footer = document.createElement("div");
        footer.className = "event-card-footer";

        if (hasStatusText) {
            footer.appendChild(createTextElement(
                "span",
                `event-card-status status-${timeStatus.kind}`,
                timeStatus.label
            ));
        }

        if (hasBudget) {
            footer.appendChild(createTextElement(
                "span",
                "event-card-budget",
                `תקציב ${Number(budget).toLocaleString("he-IL")} ₪`
            ));
        }

        body.appendChild(footer);
    }

    card.append(dateBlock, body);

    return card;
}

// מצב ריק - כשאין למשתמשת אירועים בכלל (לא בגלל חיפוש או סינון)
function createEventsEmptyState() {
    const emptyState = document.createElement("div");
    emptyState.className = "events-empty";

    emptyState.append(
        createTextElement("h2", "events-empty-title", "עדיין אין לך אירועים"),
        createTextElement(
            "p",
            "events-empty-text",
            "צרי אירוע חדש, הזמיני את החברים ותתחילו לתכנן יחד."
        )
    );

    const createButton = createTextElement(
        "button", "primary-button", "צרי את האירוע הראשון שלך"
    );
    createButton.type = "button";

    // אותה פעולה בדיוק כמו כפתור "+ אירוע חדש"
    createButton.addEventListener("click", () => {
        createEventButton.click();
        createEventFormContainer.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    emptyState.appendChild(createButton);

    return emptyState;
}


// =====================================
// חיפוש וסינון אירועים
// =====================================

// הכפתור "ניקוי" מופיע רק כשיש טקסט בשדה החיפוש
function updateClearSearchButton() {
    clearEventsSearchButton.classList.toggle(
        "hidden",
        eventsSearchInput.value === ""
    );
}

// סימון הלשונית הפעילה
function updateFilterTabs() {
    eventsFilterTabs.forEach(tab => {
        const isActive = tab.dataset.timeFilter === currentTimeFilter;

        tab.classList.toggle("active", isActive);
        tab.setAttribute("aria-selected", String(isActive));
    });
}

// איפוס החיפוש והסינון (בכניסה למסך האירועים)
function resetEventsSearchAndFilter() {
    clearTimeout(searchDebounceTimer);

    currentSearch = "";
    currentTimeFilter = "all";
    eventsSearchInput.value = "";

    updateClearSearchButton();
    updateFilterTabs();
}

// החלת חיפוש חדש - חוזרים לעמוד 1
async function applyEventsSearch() {
    const newSearch = eventsSearchInput.value.trim();

    // אין שינוי אמיתי (למשל רק רווחים) - לא שולחים בקשה
    if (newSearch === currentSearch) {
        return;
    }

    currentSearch = newSearch;
    currentPage = 1;

    await loadEvents();
}

// חיפוש תוך כדי הקלדה, עם השהייה (debounce) של 300ms
eventsSearchInput.addEventListener("input", () => {
    updateClearSearchButton();

    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(applyEventsSearch, 300);
});

// Enter - חיפוש מיידי בלי לחכות
eventsSearchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        clearTimeout(searchDebounceTimer);
        applyEventsSearch();
    }
});

// ניקוי החיפוש
clearEventsSearchButton.addEventListener("click", async () => {
    clearTimeout(searchDebounceTimer);

    eventsSearchInput.value = "";
    updateClearSearchButton();
    eventsSearchInput.focus();

    await applyEventsSearch();
});

// מעבר בין לשוניות הסינון (הכל / קרובים / שעברו)
eventsFilterTabs.forEach(tab => {
    tab.addEventListener("click", async () => {
        const newFilter = tab.dataset.timeFilter;

        if (newFilter === currentTimeFilter) {
            return;
        }

        // אם יש חיפוש שעוד ממתין ל-debounce - מצרפים אותו לאותה בקשה
        clearTimeout(searchDebounceTimer);
        currentSearch = eventsSearchInput.value.trim();

        currentTimeFilter = newFilter;
        currentPage = 1;
        updateFilterTabs();

        await loadEvents();
    });
});


// מעבר בין עמודים
document.getElementById("previousPage").addEventListener("click", async () => {
    if (currentPage > 1) {
        currentPage--;
        await loadEvents();
    }
});

document.getElementById("nextPage").addEventListener("click", async () => {
    currentPage++;
    await loadEvents();
});


// ===============================
// יצירת אירוע
// ===============================

createEventButton.addEventListener("click", () => {
    createEventFormContainer.classList.remove("hidden");
    createEventButton.classList.add("hidden");
});

cancelCreateEvent.addEventListener("click", () => {
    createEventFormContainer.classList.add("hidden");
    createEventButton.classList.remove("hidden");
    createEventForm.reset();
});

createEventForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const eventData = {
        name: document.getElementById("eventName").value.trim(),

        description:
            document.getElementById("eventDescription").value.trim() || null,

        date: new Date(
            document.getElementById("eventDate").value
        ).toISOString(),

        location:
            document.getElementById("eventLocation").value.trim() || null,

        budget:
            document.getElementById("eventBudget").value === ""
                ? null
                : Number(document.getElementById("eventBudget").value),

        managementType: Number(
            document.getElementById("managementType").value
        )
    };

    const submitButton =
        createEventForm.querySelector('button[type="submit"]');

    try {
        submitButton.disabled = true;
        submitButton.textContent = "יוצר אירוע...";

        await createEvent(eventData);

        createEventForm.reset();
        createEventFormContainer.classList.add("hidden");
        createEventButton.classList.remove("hidden");

        await loadEvents();

        eventsMessage.textContent = "האירוע נוצר בהצלחה!";

    } catch (error) {
        eventsMessage.textContent = error.message;

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "יצירת אירוע";
    }
});


// ===============================
// פרטי אירוע
// ===============================
const organizerActions =
    document.getElementById("organizerActions");

const invitationSection =
    document.getElementById("invitationSection");

const createInvitationButton =
    document.getElementById("createInvitationButton");

const invitationExpiration =
    document.getElementById("invitationExpiration");

const invitationResult =
    document.getElementById("invitationResult");

const editEventButton =
    document.getElementById("editEventButton");

const deleteEventButton =
    document.getElementById("deleteEventButton");

const editEventFormContainer =
    document.getElementById("editEventFormContainer");

const editEventForm =
    document.getElementById("editEventForm");

const cancelEditEvent =
    document.getElementById("cancelEditEvent");
async function showEventDetails(eventId) {
    currentEventId = eventId;

    eventsSection.classList.add("hidden");
    eventDetailsSection.classList.remove("hidden");

    eventDetailsMessage.textContent = "טוען פרטי אירוע...";

    itemsSection.classList.add("hidden");
    itemsList.innerHTML = "";
    itemsMessage.textContent = "";

    budgetSection.classList.add("hidden");
    expensesList.innerHTML = "";
    contributionsList.innerHTML = "";
    expensesMessage.textContent = "";
    contributionsMessage.textContent = "";

    addItemFormContainer.classList.add("hidden");
    showAddItemButton.classList.remove("hidden");

    try {
        const event = await getEventById(eventId);
        if (eventMembersSection) {
            eventMembersSection.classList.remove("hidden");
        }

        await loadEventMembers(eventId, event);
        // זיהוי תפקיד המשתמש באירוע
        const currentUserId = getCurrentUserId();

        const organizerId = Number(
            event.organizerId ?? event.OrganizerId
        );

        const isOrganizer = currentUserId === organizerId;

        currentEventOrganizerId = organizerId;

        organizerActions.classList.toggle("hidden", !isOrganizer);

        if (invitationSection) {
            invitationSection.classList.toggle("hidden", !isOrganizer);
        }

        if (invitationResult) {
            invitationResult.innerHTML = "";
        }

        const roleElement = document.getElementById("currentEventRole");

        if (roleElement) {
            roleElement.textContent = isOrganizer
                ? "את המארגנת של האירוע"
                : "את משתתפת באירוע";
        }

        document.getElementById("detailsEventName").textContent =
            event.name || event.Name || "";

        document.getElementById("detailsEventDescription").textContent =
            event.description || event.Description || "אין תיאור לאירוע";

        const date = event.date || event.Date;

        document.getElementById("detailsEventDate").textContent =
            date ? formatEventDateTime(date) : "לא צוין";

        // בלוק התאריך בכותרת (יום / חודש / יום בשבוע), כמו בכרטיס האירוע
        const dateParts = getEventDateParts(date);

        document.getElementById("detailsDateDay").textContent =
            dateParts ? dateParts.day : "—";
        document.getElementById("detailsDateMonth").textContent =
            dateParts ? dateParts.month : "";
        document.getElementById("detailsDateWeekday").textContent =
            dateParts ? dateParts.weekday : "";

        document.getElementById("detailsEventLocation").textContent =
            event.location || event.Location || "לא צוין";

        const budget = event.budget ?? event.Budget;

        document.getElementById("detailsEventBudget").textContent =
            budget == null ? "לא הוגדר" : `${budget} ₪`;

        const managementType = Number(
            event.managementType ?? event.ManagementType
        );

        const managementNames = {
            0: "ניהול פריטים בלבד",
            1: "ניהול תקציב והוצאות בלבד",
            2: "ניהול פריטים ותקציב"
        };

        document.getElementById("detailsManagementType").textContent =
            managementNames[managementType] || "לא צוין";

        const eventInfoBudget =
            document.getElementById("eventInfoBudget");

        const eventInfoManagement =
            document.getElementById("eventInfoManagement");

        if (eventInfoBudget) {
            eventInfoBudget.textContent =
                budget == null ? "לא הוגדר" : formatMoney(budget);
        }

        if (eventInfoManagement) {
            eventInfoManagement.textContent =
                managementNames[managementType] || "לא צוין";
        }

        document.getElementById("detailsEventId").textContent =
            event.id ?? event.Id;

        configureEventTabs(managementType);

        eventDetailsMessage.textContent = "";

        if (managementType === 1 || managementType === 2) {
            budgetSection.classList.remove("hidden");
            await loadBudget(eventId, event);
        }

        if (managementType === 0 || managementType === 2) {
            itemsSection.classList.remove("hidden");
            await loadItems(eventId);
        }

    } catch (error) {
        eventDetailsMessage.textContent =
            `לא ניתן לטעון את פרטי האירוע: ${error.message}`;
    }
}


// חזרה לרשימת האירועים
backToEventsButton.addEventListener("click", () => {
    eventDetailsSection.classList.add("hidden");
    eventsSection.classList.remove("hidden");

    currentEventId = null;
});

// ===============================
// ניהול פריטים
// ===============================

// טעינת פריטים מהשרת
async function loadItems(eventId) {
    itemsList.innerHTML = "";
    itemsMessage.textContent = "טוען פריטים...";

    try {
        const items = await getItemsByEvent(eventId);

        if (!items || items.length === 0) {
            itemsMessage.textContent =
                "עדיין אין פריטים באירוע. אפשר להוסיף את הפריט הראשון!";
            return;
        }

        const storedUser = JSON.parse(
            localStorage.getItem("gatherlyUser") || "{}"
        );

        const currentUserId = Number(storedUser.id ?? storedUser.Id);

        itemsMessage.textContent = "";

        for (const item of items) {
            const itemId = item.id ?? item.Id;
            const card = document.createElement("article");
            card.className = "item-card";

            // כותרת: שם הפריט + כפתורי עריכה/מחיקה
            const header = document.createElement("div");
            header.className = "item-card-header";

            const name = document.createElement("h3");
            name.textContent = item.name ?? item.Name ?? "";
            header.appendChild(name);

            const addedByUserId = Number(
                item.addedByUserId ?? item.AddedByUserId
            );

            const canManageItem =
                currentUserId === Number(currentEventOrganizerId) ||
                currentUserId === addedByUserId;

            if (canManageItem) {
                const actions = document.createElement("div");
                actions.className = "item-actions";

                const editButton = createItemIconButton(
                    "edit",
                    `עריכת ${item.name ?? item.Name ?? "הפריט"}`
                );
                editButton.addEventListener("click", () =>
                    openItemEditDialog(item)
                );

                const deleteButton = createItemIconButton(
                    "delete",
                    `מחיקת ${item.name ?? item.Name ?? "הפריט"}`
                );
                deleteButton.addEventListener("click", () =>
                    confirmAndDeleteItem(item)
                );

                actions.append(editButton, deleteButton);
                header.appendChild(actions);
            }

            const descriptionText =
                (item.description ?? item.Description ?? "").trim();

            const description = document.createElement("p");
            description.className = "item-description";
            description.textContent = descriptionText;
            description.hidden = descriptionText === "";

            const quantity = Number(item.quantity ?? item.Quantity ?? 0);

            const claimedQuantity = Number(
                item.claimedQuantity ?? item.ClaimedQuantity ?? 0
            );

            const remainingQuantity = Number(
                item.remainingQuantity ?? item.RemainingQuantity ?? 0
            );

            // פס התקדמות: כמה נתפס מתוך הכמות הנדרשת
            const progress = document.createElement("div");
            progress.className = "item-progress";

            const progressTop = document.createElement("div");
            progressTop.className = "item-progress-top";

            const progressLabel = document.createElement("span");
            progressLabel.className = "item-progress-label";
            progressLabel.textContent =
                `${claimedQuantity} / ${quantity} נתפסו`;
            progressTop.appendChild(progressLabel);

            const tags = document.createElement("div");
            tags.className = "item-tags";

            const isComplete = quantity > 0 && claimedQuantity >= quantity;

            if (isComplete) {
                const doneTag = document.createElement("span");
                doneTag.className = "item-tag item-tag-done";
                doneTag.textContent = "הושלם";
                tags.appendChild(doneTag);
            }

            const estimatedCost =
                item.estimatedCost ?? item.EstimatedCost;

            if (estimatedCost != null && estimatedCost !== "") {
                const costTag = document.createElement("span");
                costTag.className = "item-tag";
                costTag.textContent = `עלות משוערת ${formatMoney(estimatedCost)}`;
                tags.appendChild(costTag);
            }

            progressTop.appendChild(tags);

            const progressBar = document.createElement("div");
            progressBar.className = "item-progress-bar";
            progressBar.setAttribute("role", "progressbar");
            progressBar.setAttribute("aria-valuemin", "0");
            progressBar.setAttribute("aria-valuemax", String(quantity));
            progressBar.setAttribute("aria-valuenow", String(claimedQuantity));
            progressBar.setAttribute("aria-label", "כמות שנתפסה");

            const progressFill = document.createElement("span");
            progressFill.className = "item-progress-fill";
            progressFill.style.width = quantity > 0
                ? `${Math.min(100, (claimedQuantity / quantity) * 100)}%`
                : "0%";

            if (isComplete) {
                progressBar.classList.add("is-complete");
            }

            progressBar.appendChild(progressFill);
            progress.append(progressTop, progressBar);

            // הצגת התפיסות
            const claimsSection = document.createElement("div");
            claimsSection.className = "item-claims";

            const claimsTitle = document.createElement("h4");
            claimsTitle.textContent = "מי לוקח את הפריט?";
            claimsSection.appendChild(claimsTitle);

            let claims = [];

            try {
                claims = await getItemClaims(itemId);
            } catch (error) {
                const errorText = document.createElement("p");
                errorText.textContent =
                    `לא ניתן לטעון את התפיסות: ${error.message}`;
                claimsSection.appendChild(errorText);
            }

            const activeClaims = (claims || []).filter(
                claim => claim.isActive ?? claim.IsActive
            );

            if (activeClaims.length === 0) {
                const noClaims = document.createElement("p");
                noClaims.textContent = "עדיין אף אחד לא תפס את הפריט.";
                claimsSection.appendChild(noClaims);
            }

            const myClaims = activeClaims.filter(
                claim =>
                    Number(claim.userId ?? claim.UserId) === currentUserId
            );

            activeClaims.forEach(claim => {
                const claimInfo = document.createElement("p");

                const userName =
                    claim.userName ?? claim.UserName ?? "משתתף";

                const claimQuantity =
                    claim.quantity ?? claim.Quantity;

                claimInfo.textContent =
                    `${userName} — ${claimQuantity} יחידות`;

                claimsSection.appendChild(claimInfo);
            });

            // עדכון או ביטול תפיסה קיימת
            myClaims.forEach(claim => {
                const claimId = claim.id ?? claim.Id;

                const currentClaimQuantity =
                    Number(claim.quantity ?? claim.Quantity);

                const controls = document.createElement("div");
                controls.className = "claim-controls";

                const input = document.createElement("input");
                input.type = "number";
                input.min = "1";
                input.value = String(currentClaimQuantity);
                input.placeholder = "כמות חדשה";

                const updateButton = document.createElement("button");
                updateButton.type = "button";
                updateButton.className = "secondary-button";
                updateButton.textContent = "עדכון הכמות";

                updateButton.addEventListener("click", async () => {
                    const newQuantity = Number(input.value);

                    const otherClaimsQuantity = activeClaims
                        .filter(c =>
                            Number(c.id ?? c.Id) !== Number(claimId)
                        )
                        .reduce(
                            (sum, c) =>
                                sum + Number(c.quantity ?? c.Quantity),
                            0
                        );

                    const maxAllowed = quantity - otherClaimsQuantity;

                    if (
                        !Number.isInteger(newQuantity) ||
                        newQuantity < 1 ||
                        newQuantity > maxAllowed
                    ) {
                        itemsMessage.textContent =
                            `יש לבחור כמות בין 1 ל-${maxAllowed}.`;
                        return;
                    }

                    try {
                        updateButton.disabled = true;
                        updateButton.textContent = "מעדכן...";

                        await updateItemClaim(
                            claimId,
                            itemId,
                            newQuantity
                        );

                        await loadItems(eventId);

                        itemsMessage.textContent =
                            "כמות התפיסה עודכנה בהצלחה!";

                    } catch (error) {
                        if (error.status === 409) {
                            await loadItems(eventId);

                            itemsMessage.textContent = error.message;
                        } else {
                            itemsMessage.textContent =
                                `שגיאה בעדכון התפיסה: ${error.message}`;
                        }

                    } finally {
                        updateButton.disabled = false;
                        updateButton.textContent = "עדכון הכמות";
                    }
                });

                const cancelButton = document.createElement("button");
                cancelButton.type = "button";
                cancelButton.className = "danger-button";
                cancelButton.textContent = "ביטול התפיסה";

                cancelButton.addEventListener("click", async () => {
                    const confirmed = await showConfirmDialog({
                        title: "לבטל את התפיסה?",
                        message: "הפריט יחזור לרשימה ומשתתפים אחרים יוכלו לתפוס אותו.",
                        confirmText: "ביטול התפיסה",
                        cancelText: "חזרה"
                    });

                    if (!confirmed) {
                        return;
                    }

                    try {
                        cancelButton.disabled = true;
                        cancelButton.textContent = "מבטל...";

                        await cancelItemClaim(claimId);

                        await loadItems(eventId);

                        showToast("התפיסה בוטלה בהצלחה!");

                    } catch (error) {
                        showErrorDialog(
                            error.message,
                            "לא ניתן לבטל את התפיסה"
                        );

                    } finally {
                        cancelButton.disabled = false;
                        cancelButton.textContent = "ביטול התפיסה";
                    }
                });

                controls.append(input, updateButton, cancelButton);
                claimsSection.appendChild(controls);
            });

            // תפיסה חדשה — רק אם למשתמש אין כבר תפיסה
            if (myClaims.length === 0 && remainingQuantity > 0) {
                const claimControls = document.createElement("div");
                claimControls.className = "claim-controls";

                const input = document.createElement("input");
                input.type = "number";
                input.min = "1";
                input.max = String(remainingQuantity);
                input.value = "1";
                input.placeholder = "כמות לתפיסה";

                const claimButton = document.createElement("button");
                claimButton.type = "button";
                claimButton.className = "primary-button";
                claimButton.textContent = "אני לוקח/ת";

                claimButton.addEventListener("click", async () => {
                    const quantityToClaim = Number(input.value);

                    if (
                        !Number.isInteger(quantityToClaim) ||
                        quantityToClaim < 1 ||
                        quantityToClaim > remainingQuantity
                    ) {
                        itemsMessage.textContent =
                            "יש לבחור כמות תקינה מתוך הכמות שנותרה.";
                        return;
                    }

                    try {
                        claimButton.disabled = true;
                        claimButton.textContent = "שומר...";

                        await createItemClaim(itemId, quantityToClaim);

                        await loadItems(eventId);

                        itemsMessage.textContent =
                            "הפריט נתפס בהצלחה!";

                    } catch (error) {
                        if (error.status === 409) {
                            // רענון הרשימה כדי להציג את הכמות העדכנית,
                            // ורק אחר כך הצגת ההודעה (loadItems מנקה את ההודעה)
                            await loadItems(eventId);

                            itemsMessage.textContent = error.message;
                        } else {
                            itemsMessage.textContent =
                                `לא ניתן לתפוס את הפריט: ${error.message}`;
                        }

                    } finally {
                        claimButton.disabled = false;
                        claimButton.textContent = "אני לוקח/ת";
                    }
                });

                claimControls.append(input, claimButton);
                claimsSection.appendChild(claimControls);
            }

            card.append(
                header,
                description,
                progress,
                claimsSection
            );

            itemsList.appendChild(card);
        }

    } catch (error) {
        itemsMessage.textContent =
            `שגיאה בטעינת פריטים: ${error.message}`;
    }
}


// פתיחת טופס הוספת פריט
showAddItemButton.addEventListener("click", () => {
    addItemFormContainer.classList.remove("hidden");
    showAddItemButton.classList.add("hidden");
});


// ביטול הוספת פריט
cancelAddItemButton.addEventListener("click", () => {
    addItemForm.reset();

    addItemFormContainer.classList.add("hidden");
    showAddItemButton.classList.remove("hidden");
});


// שמירת פריט חדש
addItemForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (currentEventId == null) {
        itemsMessage.textContent = "לא נבחר אירוע.";
        return;
    }

    const itemData = {
        eventId: currentEventId,

        name:
            document.getElementById("itemName").value.trim(),

        description:
            document.getElementById("itemDescription").value.trim() || null,

        quantity: Number(
            document.getElementById("itemQuantity").value
        ),

        estimatedCost:
            document.getElementById("itemEstimatedCost").value === ""
                ? null
                : Number(
                    document.getElementById("itemEstimatedCost").value
                )
    };

    const submitButton =
        addItemForm.querySelector('button[type="submit"]');

    try {
        submitButton.disabled = true;
        submitButton.textContent = "שומר פריט...";

        await createItem(itemData);

        addItemForm.reset();

        addItemFormContainer.classList.add("hidden");
        showAddItemButton.classList.remove("hidden");

        await loadItems(currentEventId);

        itemsMessage.textContent = "הפריט נוסף בהצלחה!";

    } catch (error) {
        itemsMessage.textContent =
            `שגיאה בהוספת הפריט: ${error.message}`;

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "שמירת פריט";
    }
});

// =====================================
// ניהול תקציב, הוצאות והפקדות
// =====================================

function getCurrentUserId() {
    const user = JSON.parse(
        localStorage.getItem("gatherlyUser") || "{}"
    );

    return Number(user.id ?? user.Id);
}


const moneyFormatter = new Intl.NumberFormat("he-IL", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

// סכום כסף לתצוגה, למשל "1,500.00 ₪"
function formatMoney(amount) {
    return `${moneyFormatter.format(Number(amount || 0))} ₪`;
}

// טבלת כסף (הוצאות / הפקדות): כותרות עמודה + גוף.
// כותרת עמודת הפעולות מוסתרת ויזואלית (נשארת לקוראי מסך).
function createMoneyTable(mainHeader) {
    const table = document.createElement("table");
    table.className = "money-table";

    const head = document.createElement("thead");
    const headRow = document.createElement("tr");

    headRow.append(
        createTextElement("th", "", mainHeader),
        createTextElement("th", "money-col-amount", "סכום")
    );

    const actionsHeader = document.createElement("th");
    actionsHeader.className = "money-col-actions";
    actionsHeader.appendChild(
        createTextElement("span", "visually-hidden", "פעולות")
    );
    headRow.appendChild(actionsHeader);

    headRow.querySelectorAll("th").forEach(th => {
        th.scope = "col";
    });

    head.appendChild(headRow);

    const body = document.createElement("tbody");
    table.append(head, body);

    return { table, body };
}


// =====================================
// טעינת נתוני התקציב
// =====================================

async function loadBudget(eventId, event) {
    expensesList.innerHTML = "";
    contributionsList.innerHTML = "";

    expensesMessage.textContent = "טוען הוצאות...";
    contributionsMessage.textContent = "טוען הפקדות...";

    try {
        const [expenses, share, contributions] = await Promise.all([
            getExpensesByEvent(eventId),
            getExpenseShare(eventId),
            getContributionsByEvent(eventId)
        ]);

        // תקציב מתוכנן
        const budget = event.budget ?? event.Budget;

        plannedBudget.textContent =
            budget == null ? "לא הוגדר" : formatMoney(budget);

        // חישוב סך ההפקדות
        const contributionsTotal = (contributions || []).reduce(
            (sum, contribution) =>
                sum + Number(
                    contribution.amount ?? contribution.Amount ?? 0
                ),
            0
        );

        // חישוב סך ההוצאות
        const expensesTotal = (expenses || []).reduce(
            (sum, expense) =>
                sum + Number(expense.amount ?? expense.Amount ?? 0),
            0
        );

        totalContributions.textContent =
            formatMoney(contributionsTotal);

        totalExpenses.textContent =
            formatMoney(
                share.totalExpenses ??
                share.TotalExpenses ??
                expensesTotal
            );

        // יתרת הקופה = הפקדות פחות הוצאות
        const balance = contributionsTotal - expensesTotal;

        cashBalance.textContent = formatMoney(balance);
        cashBalance.classList.toggle("is-negative", balance < 0);

        // מספר משתתפים פעילים
        const membersCount = Number(
            share.activeMembersCount ??
            share.ActiveMembersCount ??
            0
        );

        activeMembersCount.textContent =
            membersCount === 1
                ? "מחולק בין משתתף פעיל אחד"
                : `מחולק בין ${membersCount} משתתפים פעילים`;

        // חלק שווה בהוצאות לכל משתתף
        const participantShare =
            share.sharePerParticipant ??
            share.SharePerParticipant;

        sharePerParticipant.textContent =
            participantShare == null
                ? "לא ניתן לחשב"
                : formatMoney(participantShare);

        // הצגת הרשימות
        renderExpenses(expenses || []);
        renderContributions(contributions || []);

        // טעינת פריטים לבחירה בטופס ההוצאה
        await loadExpenseItems(eventId);

        expensesMessage.textContent =
            (expenses || []).length === 0
                ? "עדיין לא נרשמו הוצאות."
                : "";

        contributionsMessage.textContent =
            (contributions || []).length === 0
                ? "עדיין לא נרשמו הפקדות."
                : "";

    } catch (error) {
        expensesMessage.textContent =
            `שגיאה בטעינת נתוני התקציב: ${error.message}`;

        contributionsMessage.textContent =
            `לא ניתן לטעון את הנתונים: ${error.message}`;
    }
}


// =====================================
// טעינת פריטים לטופס ההוצאות
// =====================================

async function loadExpenseItems(eventId) {
    if (!expenseItemId) return;

    expenseItemId.innerHTML =
        '<option value="">הוצאה כללית (ללא פריט)</option>';

    try {
        const items = await getItemsByEvent(eventId);

        (items || []).forEach(item => {
            const option = document.createElement("option");

            option.value = item.id ?? item.Id;
            option.textContent =
                item.name ?? item.Name ?? "פריט";

            expenseItemId.appendChild(option);
        });

    } catch (error) {
        console.error(
            "לא ניתן לטעון פריטים לטופס ההוצאות:",
            error
        );
    }
}


// =====================================
// הצגת ההוצאות
// =====================================

function renderExpenses(expenses) {
    expensesList.innerHTML = "";

    if (expenses.length === 0) return;

    const currentUserId = getCurrentUserId();
    const { table, body } = createMoneyTable("הוצאה");

    expenses.forEach(expense => {
        const id = expense.id ?? expense.Id;

        const paidByUserId =
            Number(expense.paidByUserId ?? expense.PaidByUserId);

        const row = document.createElement("tr");

        const descriptionText =
            expense.description ?? expense.Description ?? "הוצאה";

        const payerName =
            expense.paidByUserName ??
            expense.PaidByUserName ??
            "משתתף";

        const createdAt = expense.createdAt ?? expense.CreatedAt;

        // תא ראשי: התיאור, ומתחתיו מי שילם ומתי
        const details = createdAt
            ? `${payerName} · ${new Date(createdAt).toLocaleDateString("he-IL")}`
            : payerName;

        const mainCell = document.createElement("td");
        mainCell.append(
            createTextElement("span", "money-title", descriptionText),
            createTextElement("span", "money-sub", details)
        );

        const amountCell = createTextElement(
            "td",
            "money-amount",
            formatMoney(expense.amount ?? expense.Amount)
        );

        const actionsCell = document.createElement("td");
        actionsCell.className = "money-actions";

        row.append(mainCell, amountCell, actionsCell);

        // רק מי שיצר את ההוצאה יכול למחוק אותה
        if (paidByUserId === currentUserId) {
            const deleteButton = createItemIconButton(
                "delete",
                `מחיקת ההוצאה ${descriptionText}`
            );

            deleteButton.addEventListener("click", async () => {
                const confirmed = await showConfirmDialog({
                    title: "למחוק את ההוצאה?",
                    message: "ההוצאה תוסר מהתקציב והחישוב של החלק לכל משתתף יתעדכן."
                });

                if (!confirmed) return;

                try {
                    deleteButton.disabled = true;

                    await deleteExpense(id);
                    await refreshBudget();

                    showToast("ההוצאה נמחקה בהצלחה!");

                } catch (error) {
                    showErrorDialog(
                        error.message,
                        "לא ניתן למחוק את ההוצאה"
                    );

                    deleteButton.disabled = false;
                }
            });

            actionsCell.appendChild(deleteButton);
        }

        body.appendChild(row);
    });

    expensesList.appendChild(table);
}


// =====================================
// הצגת ההפקדות
// =====================================

function renderContributions(contributions) {
    contributionsList.innerHTML = "";

    if (contributions.length === 0) return;

    const currentUserId = getCurrentUserId();
    const { table, body } = createMoneyTable("משתתף");

    contributions.forEach(contribution => {
        const id = contribution.id ?? contribution.Id;

        const userId =
            Number(contribution.userId ?? contribution.UserId);

        const row = document.createElement("tr");

        const userName =
            contribution.userName ??
            contribution.UserName ??
            "משתתף";

        const nameCell = document.createElement("td");
        nameCell.appendChild(
            createTextElement("span", "money-title", userName)
        );

        const amountCell = createTextElement(
            "td",
            "money-amount",
            formatMoney(contribution.amount ?? contribution.Amount)
        );

        const actionsCell = document.createElement("td");
        actionsCell.className = "money-actions";

        row.append(nameCell, amountCell, actionsCell);

        // כל משתמש יכול לערוך ולמחוק רק את ההפקדות שלו
        if (userId === currentUserId) {
            const input = document.createElement("input");

            input.type = "number";
            input.min = "0.01";
            input.step = "0.01";

            input.value = String(
                contribution.amount ?? contribution.Amount
            );
            input.className = "money-input";
            input.setAttribute("aria-label", `סכום ההפקדה של ${userName}`);

            const updateButton = document.createElement("button");

            updateButton.type = "button";
            updateButton.className = "secondary-button";
            updateButton.textContent = "עדכון הפקדה";

            updateButton.addEventListener("click", async () => {
                const newAmount = Number(input.value);

                if (!Number.isFinite(newAmount) || newAmount <= 0) {
                    contributionsMessage.textContent =
                        "יש להזין סכום חיובי.";
                    return;
                }

                try {
                    updateButton.disabled = true;

                    await updateContribution(
                        id,
                        currentEventId,
                        newAmount
                    );

                    await refreshBudget();

                    contributionsMessage.textContent =
                        "ההפקדה עודכנה בהצלחה!";

                } catch (error) {
                    contributionsMessage.textContent =
                        `שגיאה בעדכון ההפקדה: ${error.message}`;

                } finally {
                    updateButton.disabled = false;
                }
            });

            const deleteButton = createItemIconButton(
                "delete",
                `מחיקת ההפקדה של ${userName}`
            );

            deleteButton.addEventListener("click", async () => {
                const confirmed = await showConfirmDialog({
                    title: "למחוק את ההפקדה?",
                    message: "ההפקדה תוסר מהקופה והיתרה תתעדכן."
                });

                if (!confirmed) return;

                try {
                    deleteButton.disabled = true;

                    await deleteContribution(id);
                    await refreshBudget();

                    showToast("ההפקדה נמחקה בהצלחה!");

                } catch (error) {
                    showErrorDialog(
                        error.message,
                        "לא ניתן למחוק את ההפקדה"
                    );

                    deleteButton.disabled = false;
                }
            });

            // ההפקדה שלי: הסכום הופך לשדה עריכה
            amountCell.textContent = "";
            amountCell.appendChild(input);
            actionsCell.append(updateButton, deleteButton);
        }

        body.appendChild(row);
    });

    contributionsList.appendChild(table);
}


// =====================================
// רענון נתוני התקציב
// =====================================

async function refreshBudget() {
    if (currentEventId == null) return;

    const event = await getEventById(currentEventId);

    await loadBudget(currentEventId, event);
}


// =====================================
// בחירת פריט ומילוי תיאור ההוצאה
// =====================================

if (expenseItemId) {
    expenseItemId.addEventListener("change", () => {
        const selectedOption =
            expenseItemId.options[expenseItemId.selectedIndex];

        if (expenseItemId.value) {
            expenseDescription.value = selectedOption.textContent;
        } else {
            expenseDescription.value = "";
        }
    });
}


// =====================================
// הוספת הוצאה
// =====================================

addExpenseForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (currentEventId == null) return;

    const amount = Number(expenseAmount.value);
    const description = expenseDescription.value.trim();

    const itemId = expenseItemId && expenseItemId.value
        ? Number(expenseItemId.value)
        : null;

    if (!Number.isFinite(amount) || amount <= 0) {
        expensesMessage.textContent = "יש להזין סכום חיובי.";
        return;
    }

    if (!description) {
        expensesMessage.textContent = "יש להזין תיאור להוצאה.";
        return;
    }

    const button = addExpenseForm.querySelector(
        'button[type="submit"]'
    );

    try {
        button.disabled = true;
        button.textContent = "שומר...";

        await createExpense(
            currentEventId,
            amount,
            description,
            itemId
        );

        addExpenseForm.reset();

        await refreshBudget();

        expensesMessage.textContent =
            "ההוצאה נוספה בהצלחה!";

    } catch (error) {
        expensesMessage.textContent =
            `שגיאה בהוספת ההוצאה: ${error.message}`;

    } finally {
        button.disabled = false;
        button.textContent = "שמירת הוצאה";
    }
});


// =====================================
// הוספת הפקדה לקופה
// =====================================

addContributionForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (currentEventId == null) return;

    const amount = Number(contributionAmount.value);

    if (!Number.isFinite(amount) || amount <= 0) {
        contributionsMessage.textContent =
            "יש להזין סכום הפקדה חיובי.";
        return;
    }

    const button = addContributionForm.querySelector(
        'button[type="submit"]'
    );

    try {
        button.disabled = true;
        button.textContent = "שומר...";

        await createContribution(currentEventId, amount);

        addContributionForm.reset();

        await refreshBudget();

        contributionsMessage.textContent =
            "ההפקדה נוספה בהצלחה!";

    } catch (error) {
        contributionsMessage.textContent =
            `שגיאה בהוספת ההפקדה: ${error.message}`;

    } finally {
        button.disabled = false;
        button.textContent = "הפקדת כסף לקופה";
    }
});


// =====================================
// ניווט בין לשוניות האירוע
// =====================================

const eventTabs = document.querySelectorAll(".event-tab");

eventTabs.forEach(tab => {
    tab.addEventListener("click", () => {
        if (tab.classList.contains("hidden")) return;

        const targetId = tab.dataset.tab;

        // הסרת סימון מכל הלשוניות
        eventTabs.forEach(item => {
            item.classList.remove("active");
        });

        // הסתרת כל האזורים
        document.querySelectorAll(".event-tab-panel").forEach(panel => {
            panel.classList.add("hidden");
        });

        // סימון הלשונית שנבחרה
        tab.classList.add("active");

        // הצגת האזור המתאים
        const targetPanel = document.getElementById(targetId);

        if (targetPanel) {
            targetPanel.classList.remove("hidden");
        }
    });
});


// הצגת הלשוניות בהתאם לסוג הניהול של האירוע
function configureEventTabs(managementType) {
    const itemsTab = document.querySelector(
        '[data-tab="itemsPanel"]'
    );

    const budgetTab = document.querySelector(
        '[data-tab="budgetPanel"]'
    );

    const infoTab = document.querySelector(
        '[data-tab="eventInfoPanel"]'
    );

    if (!itemsTab || !budgetTab || !infoTab) return;

    // אירוע תקציבי בלבד לא מציג לשונית פריטים
    itemsTab.classList.toggle(
        "hidden",
        managementType === 1
    );

    // אירוע פריטים בלבד לא מציג לשונית תקציב
    budgetTab.classList.toggle(
        "hidden",
        managementType === 0
    );

    // בכל כניסה לאירוע מתחילים בפרטי האירוע
    eventTabs.forEach(tab => {
        tab.classList.remove("active");
    });

    document.querySelectorAll(".event-tab-panel").forEach(panel => {
        panel.classList.add("hidden");
    });

    infoTab.classList.add("active");

    const infoPanel =
        document.getElementById("eventInfoPanel");

    if (infoPanel) {
        infoPanel.classList.remove("hidden");
    }
}


// =====================================
// התנתקות
// =====================================

function logout() {
    localStorage.removeItem("gatherlyToken");
    localStorage.removeItem("gatherlyUser");

    eventsSection.classList.add("hidden");
    eventDetailsSection.classList.add("hidden");
    authSection.classList.remove("hidden");
    document.getElementById("authLayout").classList.remove("hidden");

    logoutButton.classList.add("hidden");
    document.getElementById("adminUsersSection").classList.add("hidden");
    document.getElementById("adminUsersButton").classList.add("hidden");

    currentEventId = null;

    showLogin();
}

logoutButton.addEventListener("click", logout);


// =====================================
// שחזור התחברות לאחר רענון
// =====================================

const hasInvitationLink = capturePendingInvitation();

if (localStorage.getItem("gatherlyToken")) {
    showEventsScreen();
} else {
    showLogin();

    // הגיעה דרך קישור הזמנה אבל עדיין לא מחוברת
    if (hasInvitationLink) {
        showMessage("הוזמנת לאירוע! התחברי או הירשמי, וההצטרפות תתבצע אוטומטית.");
    }
}
editEventButton.addEventListener("click", async () => {
    try {
        const event = await getEventById(currentEventId);

        document.getElementById("editEventName").value =
            event.name ?? event.Name ?? "";

        document.getElementById("editEventDescription").value =
            event.description ?? event.Description ?? "";

        const date = event.date ?? event.Date;

        if (date) {
            const localDate = new Date(date);
            const offset = localDate.getTimezoneOffset() * 60000;

            document.getElementById("editEventDate").value =
                new Date(localDate.getTime() - offset)
                    .toISOString()
                    .slice(0, 16);
        }

        document.getElementById("editEventLocation").value =
            event.location ?? event.Location ?? "";

        document.getElementById("editEventBudget").value =
            event.budget ?? event.Budget ?? "";

        editEventFormContainer.classList.remove("hidden");

    } catch (error) {
        eventDetailsMessage.textContent = error.message;
    }
});

cancelEditEvent.addEventListener("click", () => {
    editEventFormContainer.classList.add("hidden");
    editEventForm.reset();
});

editEventForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const eventData = {
        name: document.getElementById("editEventName").value.trim(),

        description:
            document.getElementById("editEventDescription").value.trim() || null,

        date: new Date(
            document.getElementById("editEventDate").value
        ).toISOString(),

        location:
            document.getElementById("editEventLocation").value.trim() || null,

        budget:
            document.getElementById("editEventBudget").value === ""
                ? null
                : Number(document.getElementById("editEventBudget").value)
    };

    try {
        await updateEvent(currentEventId, eventData);

        editEventFormContainer.classList.add("hidden");

        // רענון פרטי האירוע
        await showEventDetails(currentEventId);

        // רענון רשימת האירועים במסך הראשי
        await loadEvents();

        eventsMessage.textContent = "האירוע עודכן בהצלחה!";

        eventDetailsMessage.textContent =
            "פרטי האירוע עודכנו בהצלחה!";

    } catch (error) {
        eventDetailsMessage.textContent =
            `שגיאה בעדכון האירוע: ${error.message}`;
    }
});
deleteEventButton.addEventListener("click", async () => {
    const confirmed = await showConfirmDialog({
        title: "למחוק את האירוע?",
        message: "הפעולה תמחק גם את הפריטים, ההוצאות וההזמנות שלו."
    });

    if (!confirmed) {
        return;
    }

    try {
        await deleteEvent(currentEventId);

        currentEventId = null;

        eventDetailsSection.classList.add("hidden");
        eventsSection.classList.remove("hidden");

        await loadEvents();

        showToast("האירוע נמחק בהצלחה!");

    } catch (error) {
        showErrorDialog(error.message, "לא ניתן למחוק את האירוע");
    }
});

// =====================================
// מערכת הזמנות והצטרפות לאירוע
// =====================================

// יצירת קוד הזמנה
if (createInvitationButton) {
    createInvitationButton.addEventListener("click", async () => {
        if (currentEventId == null) {
            invitationResult.textContent = "לא נבחר אירוע.";
            return;
        }

        const expiresInDays = Number(
            invitationExpiration.value
        );

        try {
            createInvitationButton.disabled = true;
            createInvitationButton.textContent = "יוצר הזמנה...";

            const invitation = await createInvitation(
                currentEventId,
                expiresInDays
            );

            const token =
                invitation.token ?? invitation.Token;

            if (!token) {
                throw new Error("לא התקבל קוד הזמנה מהשרת.");
            }

            renderInvitationResult(token);

        } catch (error) {
            invitationResult.textContent =
                `שגיאה ביצירת ההזמנה: ${error.message}`;

        } finally {
            createInvitationButton.disabled = false;
            createInvitationButton.textContent =
                "יצירת קישור הזמנה";
        }
    });
}


// =====================================
// קישור הזמנה ושיתוף
// =====================================

// בניית קישור הזמנה: כתובת האתר הנוכחית + ?invite=קוד
function buildInvitationLink(token) {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("invite", token);
    return url.toString();
}

// העתקה ללוח, עם עדכון טקסט הכפתור
async function copyWithFeedback(text, button, successText, messageElement) {
    const originalText = button.textContent;

    try {
        await navigator.clipboard.writeText(text);
        button.textContent = successText;
        setTimeout(() => {
            button.textContent = originalText;
        }, 2000);
    } catch (error) {
        messageElement.textContent =
            "לא ניתן להעתיק אוטומטית. אפשר לסמן ולהעתיק ידנית.";
    }
}

// הצגת ההזמנה שנוצרה: קישור, שיתוף לוואטסאפ וקוד
function renderInvitationResult(token) {
    const link = buildInvitationLink(token);
    const eventName =
        document.getElementById("detailsEventName").textContent.trim();

    const shareText = eventName
        ? `הוזמנת להצטרף לאירוע "${eventName}" ב-Gatherly!\nלהצטרפות לחצו על הקישור:\n${link}`
        : `הוזמנת להצטרף לאירוע ב-Gatherly!\nלהצטרפות לחצו על הקישור:\n${link}`;

    invitationResult.innerHTML = "";

    const successMessage = document.createElement("p");
    successMessage.textContent = "ההזמנה נוצרה בהצלחה! שלחי את הקישור למשתתפים:";

    // שדה הקישור (לקריאה בלבד, נבחר כולו בלחיצה)
    const linkInput = document.createElement("input");
    linkInput.type = "text";
    linkInput.readOnly = true;
    linkInput.value = link;
    linkInput.dir = "ltr";
    linkInput.className = "invitation-link";
    linkInput.setAttribute("aria-label", "קישור ההזמנה");
    linkInput.addEventListener("focus", () => linkInput.select());

    const actions = document.createElement("div");
    actions.className = "invitation-share-actions";

    // שיתוף לוואטסאפ
    const whatsappLink = document.createElement("a");
    whatsappLink.className = "primary-button whatsapp-button";
    whatsappLink.href =
        `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    whatsappLink.target = "_blank";
    whatsappLink.rel = "noopener noreferrer";
    whatsappLink.textContent = "שיתוף בוואטסאפ";

    const copyMessage = document.createElement("p");
    copyMessage.className = "copy-message";

    // העתקת קישור
    const copyLinkButton = document.createElement("button");
    copyLinkButton.type = "button";
    copyLinkButton.className = "secondary-button";
    copyLinkButton.textContent = "העתקת קישור";
    copyLinkButton.addEventListener("click", () =>
        copyWithFeedback(link, copyLinkButton, "הקישור הועתק!", copyMessage)
    );

    actions.append(whatsappLink, copyLinkButton);

    // שיתוף דרך תפריט השיתוף של הטלפון (אם הדפדפן תומך)
    if (navigator.share) {
        const shareButton = document.createElement("button");
        shareButton.type = "button";
        shareButton.className = "secondary-button";
        shareButton.textContent = "שיתוף…";
        shareButton.addEventListener("click", async () => {
            try {
                await navigator.share({
                    title: "הזמנה ל-Gatherly",
                    text: shareText
                });
            } catch (error) {
                // המשתמשת סגרה את חלון השיתוף - אין צורך להציג שגיאה
            }
        });
        actions.append(shareButton);
    }

    // הקוד עצמו, למי שמעדיף להקליד אותו ידנית
    const codeLine = document.createElement("p");
    codeLine.className = "invitation-code-line";
    codeLine.append("או קוד הזמנה: ");

    const tokenValue = document.createElement("strong");
    tokenValue.textContent = token;
    tokenValue.className = "invitation-token";

    const copyCodeButton = document.createElement("button");
    copyCodeButton.type = "button";
    copyCodeButton.className = "link-button";
    copyCodeButton.textContent = "העתקה";
    copyCodeButton.addEventListener("click", () =>
        copyWithFeedback(token, copyCodeButton, "הועתק!", copyMessage)
    );

    codeLine.append(tokenValue, " ", copyCodeButton);

    invitationResult.append(
        successMessage,
        linkInput,
        actions,
        codeLine,
        copyMessage
    );
}


// =====================================
// הצטרפות אוטומטית דרך קישור הזמנה
// =====================================

// קריאת קוד ההזמנה מהכתובת ושמירתו עד שהמשתמשת מחוברת
function capturePendingInvitation() {
    const url = new URL(window.location.href);
    const token = url.searchParams.get("invite");

    if (!token) {
        return null;
    }

    sessionStorage.setItem(PENDING_INVITE_KEY, token.trim());

    // ניקוי הקוד מהכתובת, כדי שרענון לא ינסה להצטרף שוב
    url.searchParams.delete("invite");
    window.history.replaceState({}, "", url.toString());

    return token;
}

// הצטרפות לאירוע אם יש הזמנה ממתינה (נקרא אחרי כניסה למסך האירועים)
async function handlePendingInvitation() {
    const token = sessionStorage.getItem(PENDING_INVITE_KEY);

    if (!token) {
        return;
    }

    sessionStorage.removeItem(PENDING_INVITE_KEY);

    const messageElement = document.getElementById("joinEventMessage");
    messageElement.textContent = "מצטרף לאירוע מתוך ההזמנה...";

    try {
        const result = await joinEventByToken(token);

        const isOrganizer = result?.isOrganizer ?? result?.IsOrganizer;
        const eventId = result?.eventId ?? result?.EventId;

        const successText = isOrganizer
            ? "את המארגנת של האירוע הזה, כך שכבר יש לך גישה אליו."
            : "הצטרפת לאירוע בהצלחה!";

        messageElement.textContent = successText;
        showToast(successText);

        await loadEvents();

        // פתיחת האירוע שהצטרפו אליו
        if (eventId) {
            await showEventDetails(eventId);
        }

    } catch (error) {
        messageElement.textContent =
            `לא ניתן להצטרף לאירוע: ${error.message}`;
    }
}


// =====================================
// הצטרפות לאירוע באמצעות קוד
// =====================================

const joinEventForm =
    document.getElementById("joinEventForm");

const joinEventMessage =
    document.getElementById("joinEventMessage");

if (joinEventForm) {
    joinEventForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const token = document
            .getElementById("invitationToken")
            .value
            .trim();

        if (!token) {
            joinEventMessage.textContent =
                "יש להזין קוד הזמנה.";
            return;
        }

        const submitButton =
            joinEventForm.querySelector('button[type="submit"]');

        try {
            submitButton.disabled = true;
            submitButton.textContent = "מצטרף לאירוע...";

            await joinEventByToken(token);

            joinEventForm.reset();

            joinEventMessage.textContent =
                "הצטרפת לאירוע בהצלחה!";

            await loadEvents();

        } catch (error) {
            joinEventMessage.textContent =
                `לא ניתן להצטרף לאירוע: ${error.message}`;

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "הצטרפות לאירוע";
        }
    });
}

// =====================================
// טעינת משתתפי האירוע
// =====================================


async function loadEventMembers(eventId, event) {
    if (!eventMembersList || !eventMembersMessage) return;

    eventMembersList.innerHTML = "";
    eventMembersMessage.textContent = "טוען משתתפים...";

    try {
        const members = await getEventMembers(eventId);

        // פרטי המארגן מתוך פרטי האירוע
        const organizerId = Number(
            event.organizerId ?? event.OrganizerId
        );

        const organizerName =
            event.organizerName ??
            event.OrganizerName ??
            "מארגן האירוע";

        // הצגת המארגן
        const organizerCard = document.createElement("div");
        organizerCard.className = "item-card organizer-card";

        const organizerNameElement = document.createElement("h4");
        organizerNameElement.textContent = organizerName;

        const organizerRole = document.createElement("p");
        organizerRole.textContent = "מנהל האירוע";

        organizerCard.append(
            organizerNameElement,
            organizerRole
        );

        eventMembersList.appendChild(organizerCard);

        // מניעת הצגה כפולה של המארגן
        const otherMembers = (members || []).filter(member => {
            const memberUserId = Number(
                member.userId ?? member.UserId
            );

            return memberUserId !== organizerId;
        });

        if (otherMembers.length === 0) {
            eventMembersMessage.textContent =
                "עדיין אין משתתפים נוספים באירוע.";
            return;
        }

        eventMembersMessage.textContent = "";

        // הצגת שאר המשתתפים
        otherMembers.forEach(member => {
            const card = document.createElement("div");
            card.className = "item-card";

            const name = document.createElement("h4");
            name.textContent =
                member.userName ??
                member.UserName ??
                member.fullName ??
                member.FullName ??
                "משתתף";

            const role = document.createElement("p");
            role.textContent = "משתתף";

            const joinedAt =
                member.joinedAt ?? member.JoinedAt;

            card.append(name, role);

            if (joinedAt) {
                const date = document.createElement("p");
                date.textContent =
                    `הצטרפות: ${new Date(joinedAt).toLocaleDateString("he-IL")}`;

                card.appendChild(date);
            }

            eventMembersList.appendChild(card);
        });

    } catch (error) {
        eventMembersMessage.textContent =
            `לא ניתן לטעון את המשתתפים: ${error.message}`;
    }
}


// הצגה והסתרה של סיסמה באמצעות סמל עין בלבד
document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
        const inputId = button.dataset.passwordToggle;
        const passwordInput = document.getElementById(inputId);

        if (!passwordInput) return;

        const shouldShow = passwordInput.type === "password";
        passwordInput.type = shouldShow ? "text" : "password";

        button.setAttribute("aria-pressed", String(shouldShow));
        button.setAttribute(
            "aria-label",
            shouldShow ? "הסתרת סיסמה" : "הצגת סיסמה"
        );

        const svg = button.querySelector("svg");
        if (!svg) return;

        const slash = svg.querySelector(".eye-slash");

        if (shouldShow && slash) {
            slash.remove();
        } else if (!shouldShow && !slash) {
            const line = document.createElementNS(
                "http://www.w3.org/2000/svg",
                "path"
            );

            line.setAttribute("d", "M3 3l18 18");
            line.setAttribute("class", "eye-slash");

            svg.appendChild(line);
        }
    });
});




// =====================================
// ניהול משתמשים (Admin בלבד)
// =====================================

const adminUsersSection = document.getElementById("adminUsersSection");
const adminUsersMessage = document.getElementById("adminUsersMessage");
const adminUsersTableBody = document.getElementById("adminUsersTableBody");
const adminPreviousPage = document.getElementById("adminPreviousPage");
const adminNextPage = document.getElementById("adminNextPage");
const adminPageInfo = document.getElementById("adminPageInfo");

const adminPageSize = 10;
let adminCurrentPage = 1;

// קריאת ה-payload של ה-JWT (Base64Url, כולל תמיכה בעברית)
function getTokenPayload() {
    const token = localStorage.getItem("gatherlyToken");

    if (!token) {
        return null;
    }

    try {
        const base64 = token.split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
        const bytes = Uint8Array.from(atob(padded), c => c.charCodeAt(0));

        return JSON.parse(new TextDecoder().decode(bytes));
    } catch {
        return null;
    }
}

// בדיקה האם המשתמש המחובר הוא Admin לפי ה-role ב-JWT
function isAdminUser() {
    const payload = getTokenPayload();

    if (!payload) {
        return false;
    }

    const roleClaim =
        payload.role ??
        payload.roles ??
        payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];

    const roles = Array.isArray(roleClaim) ? roleClaim : [roleClaim];

    return roles.some(
        role => typeof role === "string" && role.toLowerCase() === "admin"
    );
}

// הצגה/הסתרה של כפתור הניהול לפי התפקיד
function updateAdminButtonVisibility() {
    adminUsersButton.classList.toggle("hidden", !isAdminUser());
}

function formatAdminDate(value) {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleDateString("he-IL");
}

async function loadAdminUsers() {
    adminUsersTableBody.innerHTML = "";
    adminUsersMessage.textContent = "טוען משתמשים...";

    try {
        const result = await getAdminUsers(adminCurrentPage, adminPageSize);

        const users = Array.isArray(result)
            ? result
            : (result?.items || result?.Items || []);

        const totalPages = Math.max(
            1,
            result?.totalPages ??
            result?.TotalPages ??
            Math.ceil(
                (result?.totalCount ?? result?.TotalCount ?? users.length) /
                adminPageSize
            )
        );

        const totalCount =
            result?.totalCount ?? result?.TotalCount ?? users.length;

        setAdminStat(adminUsersCount, totalCount);

        const hasResults = totalCount > 0;

        // אין תוצאות – מסתירים את שורת העמודים ומשאירים רק את ההודעה
        adminPageInfo
            .closest(".pagination")
            .classList.toggle("hidden", !hasResults);

        adminUsersMessage.textContent =
            users.length === 0 ? "לא נמצאו משתמשים." : "";

        users.forEach(user => {
            const row = document.createElement("tr");

            const values = [
                user.id ?? user.Id ?? "—",
                user.fullName ?? user.FullName ?? "—",
                user.email ?? user.Email ?? "—",
                user.role ?? user.Role ?? "—",
                formatAdminDate(user.createdAt ?? user.CreatedAt)
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            adminUsersTableBody.appendChild(row);
        });

        adminPageInfo.textContent =
            `עמוד ${adminCurrentPage} מתוך ${totalPages}`;

        adminPreviousPage.disabled = adminCurrentPage <= 1;
        adminNextPage.disabled = adminCurrentPage >= totalPages;

    } catch (error) {
        adminUsersMessage.textContent =
            `שגיאה בטעינת המשתמשים: ${error.message}`;

        adminPreviousPage.disabled = adminCurrentPage <= 1;
        adminNextPage.disabled = true;
    }
}

async function showAdminUsersScreen() {
    if (!isAdminUser()) {
        return;
    }

    eventsSection.classList.add("hidden");
    eventDetailsSection.classList.add("hidden");
    adminUsersSection.classList.remove("hidden");

    currentEventId = null;
    adminCurrentPage = 1;

    showAdminTab("users");

    loadAdminStats();

    await loadAdminUsers();
}

adminUsersButton.addEventListener("click", showAdminUsersScreen);

document.getElementById("backFromAdminButton")
    .addEventListener("click", showEventsScreen);

adminPreviousPage.addEventListener("click", async () => {
    if (adminCurrentPage > 1) {
        adminCurrentPage--;
        await loadAdminUsers();
    }
});

adminNextPage.addEventListener("click", async () => {
    adminCurrentPage++;
    await loadAdminUsers();
});



// =====================================
// עריכה ומחיקה של פריט
// =====================================

const itemEditDialog = document.getElementById("itemEditDialog");
const itemEditForm = document.getElementById("itemEditForm");
const itemEditMessage = document.getElementById("itemEditMessage");

let editingItem = null;

const ITEM_ICONS = {
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
    delete: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>'
};

function createItemIconButton(type, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `item-icon-button item-icon-${type}`;
    button.title = type === "edit" ? "עריכה" : "מחיקה";
    button.setAttribute("aria-label", label);
    button.innerHTML = ITEM_ICONS[type];
    return button;
}

function openItemEditDialog(item) {
    editingItem = item;

    const estimatedCost = item.estimatedCost ?? item.EstimatedCost;

    document.getElementById("editItemName").value =
        item.name ?? item.Name ?? "";

    document.getElementById("editItemDescription").value =
        item.description ?? item.Description ?? "";

    document.getElementById("editItemQuantity").value =
        String(item.quantity ?? item.Quantity ?? 1);

    document.getElementById("editItemEstimatedCost").value =
        estimatedCost == null ? "" : String(estimatedCost);

    itemEditMessage.textContent = "";
    itemEditDialog.showModal();
}

// מחיקת פריט – אישור בחלון המעוצב ואז DELETE /api/Items/{id}
async function confirmAndDeleteItem(item) {
    const itemId = item.id ?? item.Id;
    const itemName = item.name ?? item.Name ?? "";

    const confirmed = await showConfirmDialog({
        title: "למחוק את הפריט?",
        message: `הפריט "${itemName}" יימחק מהאירוע, כולל מי שכבר תפס אותו.`
    });

    if (!confirmed) {
        return;
    }

    try {
        await deleteItem(itemId);
        await loadItems(currentEventId);

        showToast("הפריט נמחק.");

    } catch (error) {
        // למשל 409 – מציגים את ההודעה מהשרת
        showErrorDialog(error.message, "לא ניתן למחוק את הפריט");
    }
}

// שמירת עריכה – PUT /api/Items/{id}
itemEditForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!editingItem) {
        return;
    }

    const itemId = editingItem.id ?? editingItem.Id;

    const name = document.getElementById("editItemName").value.trim();
    const quantity = Number(
        document.getElementById("editItemQuantity").value
    );
    const costValue =
        document.getElementById("editItemEstimatedCost").value;

    if (!name) {
        itemEditMessage.textContent = "יש להזין שם לפריט.";
        return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
        itemEditMessage.textContent = "הכמות חייבת להיות מספר שלם וחיובי.";
        return;
    }

    const itemData = {
        eventId: currentEventId,
        name,
        description:
            document.getElementById("editItemDescription").value.trim() || null,
        quantity,
        estimatedCost: costValue === "" ? null : Number(costValue)
    };

    const submitButton = itemEditForm.querySelector('button[type="submit"]');

    try {
        submitButton.disabled = true;
        submitButton.textContent = "שומר...";
        itemEditMessage.textContent = "";

        await updateItem(itemId, itemData);

        itemEditDialog.close();
        editingItem = null;

        await loadItems(currentEventId);
        showToast("הפריט עודכן בהצלחה!");

    } catch (error) {
        // למשל 409 – מציגים את ההודעה מהשרת בתוך החלון
        itemEditMessage.textContent = error.message;

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "שמירה";
    }
});

// סגירת חלון העריכה: כפתור ביטול או לחיצה על הרקע
[itemEditDialog].forEach(dialog => {
    dialog.querySelectorAll("[data-close-dialog]").forEach(button => {
        button.addEventListener("click", () => dialog.close());
    });

    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
});



// =====================================
// רכיבי הודעה מעוצבים: אישור, שגיאה ו-toast
// (במקום alert / confirm של הדפדפן)
// =====================================

const appDialog = document.getElementById("appDialog");
const appDialogIcon = document.getElementById("appDialogIcon");
const appDialogTitle = document.getElementById("appDialogTitle");
const appDialogText = document.getElementById("appDialogText");
const appDialogConfirm = document.getElementById("appDialogConfirm");
const appDialogCancel = document.getElementById("appDialogCancel");
const toastContainer = document.getElementById("toastContainer");

const APP_DIALOG_ICONS = {
    warning: '<svg viewBox="0 0 24 24"><path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5M12 17.2v.1"/></svg>',
    error: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>'
};

let appDialogResolve = null;

// סגירת החלון והחזרת התוצאה (true = אישור, false = ביטול)
function finishAppDialog(result) {
    const resolve = appDialogResolve;
    appDialogResolve = null;

    if (appDialog.open) {
        appDialog.close();
    }

    if (resolve) {
        resolve(result);
    }
}

function openAppDialog({ type, title, message, confirmText, cancelText }) {
    // אם חלון קודם עדיין פתוח – נחשב כביטול שלו
    finishAppDialog(false);

    return new Promise(resolve => {
        appDialogResolve = resolve;

        appDialog.classList.toggle("is-error", type === "error");

        appDialogIcon.className = `app-dialog-icon is-${type}`;
        appDialogIcon.innerHTML = APP_DIALOG_ICONS[type];

        appDialogTitle.textContent = title;
        appDialogText.textContent = message || "";
        appDialogText.hidden = !message;

        appDialogConfirm.textContent = confirmText;
        appDialogConfirm.className =
            type === "error" ? "primary-button" : "danger-button";

        appDialogCancel.textContent = cancelText || "ביטול";
        appDialogCancel.classList.toggle("hidden", type === "error");

        appDialog.showModal();

        // פוקוס על הכפתור הבטוח
        (type === "error" ? appDialogConfirm : appDialogCancel).focus();
    });
}

// אישור פעולה – מחזיר Promise<boolean>
function showConfirmDialog({
    title,
    message = "",
    confirmText = "מחיקה",
    cancelText = "ביטול"
}) {
    return openAppDialog({
        type: "warning",
        title,
        message,
        confirmText,
        cancelText
    });
}

// הודעת שגיאה – חלון עם כפתור "הבנתי"
function showErrorDialog(message, title = "משהו השתבש") {
    return openAppDialog({
        type: "error",
        title,
        message,
        confirmText: "הבנתי"
    });
}

// הודעת הצלחה קצרה שנעלמת לבד
function showToast(message, duration = 3000) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;

    toastContainer.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("is-visible"));

    setTimeout(() => {
        toast.classList.remove("is-visible");
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

appDialogConfirm.addEventListener("click", () => finishAppDialog(true));
appDialogCancel.addEventListener("click", () => finishAppDialog(false));

// Esc – נחשב כביטול
appDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    finishAppDialog(false);
});

// לחיצה על הרקע המעומעם – נחשבת כביטול
appDialog.addEventListener("click", (event) => {
    if (event.target === appDialog) {
        finishAppDialog(false);
    }
});



// =====================================
// מסך הניהול – לשוניות "משתמשים" ו"אירועים"
// =====================================

const adminUsersTab = document.getElementById("adminUsersTab");
const adminEventsTab = document.getElementById("adminEventsTab");
const adminUsersPanel = document.getElementById("adminUsersPanel");
const adminEventsPanel = document.getElementById("adminEventsPanel");

const adminEventsMessage = document.getElementById("adminEventsMessage");
const adminEventsTableWrapper =
    document.getElementById("adminEventsTableWrapper");
const adminEventsTableBody = document.getElementById("adminEventsTableBody");
const adminEventsPagination = document.getElementById("adminEventsPagination");
const adminEventsPageInfo = document.getElementById("adminEventsPageInfo");
const adminEventsPreviousPage =
    document.getElementById("adminEventsPreviousPage");
const adminEventsNextPage = document.getElementById("adminEventsNextPage");

const adminEventsPageSize = 10;
let adminEventsCurrentPage = 1;

function showAdminTab(tabName) {
    const isEvents = tabName === "events";

    adminUsersTab.classList.toggle("active", !isEvents);
    adminEventsTab.classList.toggle("active", isEvents);

    adminUsersTab.setAttribute("aria-selected", String(!isEvents));
    adminEventsTab.setAttribute("aria-selected", String(isEvents));

    adminUsersPanel.classList.toggle("hidden", isEvents);
    adminEventsPanel.classList.toggle("hidden", !isEvents);
}

adminUsersTab.addEventListener("click", async () => {
    showAdminTab("users");
    await loadAdminUsers();
});

adminEventsTab.addEventListener("click", async () => {
    showAdminTab("events");
    adminEventsCurrentPage = 1;
    await loadAdminEvents();
});

const ADMIN_DELETE_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>';

// טעינת כל האירועים במערכת – GET /api/admin/events
async function loadAdminEvents() {
    adminEventsTableBody.innerHTML = "";
    adminEventsMessage.textContent = "טוען אירועים...";
    adminEventsTableWrapper.classList.add("hidden");
    adminEventsPagination.classList.add("hidden");

    try {
        const result = await getAdminEvents(
            adminEventsCurrentPage,
            adminEventsPageSize
        );

        const events = Array.isArray(result)
            ? result
            : (result?.items || result?.Items || []);

        const totalCount =
            result?.totalCount ?? result?.TotalCount ?? events.length;

        setAdminStat(adminEventsCount, totalCount);

        const totalPages = Math.max(
            1,
            result?.totalPages ??
            result?.TotalPages ??
            Math.ceil(totalCount / adminEventsPageSize)
        );

        // עמוד שהתרוקן (למשל אחרי מחיקת האירוע האחרון בו) – חוזרים עמוד אחורה
        if (events.length === 0 && totalCount > 0 && adminEventsCurrentPage > 1) {
            adminEventsCurrentPage = Math.min(adminEventsCurrentPage - 1, totalPages);
            return loadAdminEvents();
        }

        // אין אירועים – הודעה בלבד, בלי טבלה ובלי שורת העמודים
        if (totalCount === 0) {
            adminEventsMessage.textContent = "אין אירועים במערכת.";
            return;
        }

        adminEventsMessage.textContent = "";
        adminEventsTableWrapper.classList.remove("hidden");
        adminEventsPagination.classList.remove("hidden");

        events.forEach(event => {
            const eventId = event.id ?? event.Id;
            const eventName = event.name ?? event.Name ?? "";

            const row = document.createElement("tr");

            const values = [
                eventName || "—",
                formatAdminDate(event.date ?? event.Date),
                event.location ?? event.Location ?? "—",
                event.organizerName ?? event.OrganizerName ?? "—"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value || "—";
                row.appendChild(cell);
            });

            const actionsCell = document.createElement("td");
            actionsCell.className = "admin-actions-col";

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "item-icon-button item-icon-delete";
            deleteButton.title = "מחיקה";
            deleteButton.setAttribute("aria-label", `מחיקת האירוע ${eventName}`);
            deleteButton.innerHTML = ADMIN_DELETE_ICON;

            deleteButton.addEventListener("click", () =>
                confirmAndDeleteAdminEvent(eventId, deleteButton)
            );

            actionsCell.appendChild(deleteButton);
            row.appendChild(actionsCell);

            adminEventsTableBody.appendChild(row);
        });

        adminEventsPageInfo.textContent =
            `עמוד ${adminEventsCurrentPage} מתוך ${totalPages}`;

        adminEventsPreviousPage.disabled = adminEventsCurrentPage <= 1;
        adminEventsNextPage.disabled = adminEventsCurrentPage >= totalPages;

    } catch (error) {
        adminEventsMessage.textContent =
            `שגיאה בטעינת האירועים: ${error.message}`;
    }
}

// מחיקת אירוע – אישור בחלון המעוצב ואז DELETE /api/admin/events/{id}
async function confirmAndDeleteAdminEvent(eventId, button) {
    const confirmed = await showConfirmDialog({
        title: "למחוק את האירוע?",
        message: "הפעולה תמחק גם את הפריטים, ההוצאות וההזמנות שלו."
    });

    if (!confirmed) {
        return;
    }

    try {
        button.disabled = true;

        await adminDeleteEvent(eventId);

        showToast("האירוע נמחק בהצלחה!");
        await loadAdminEvents();

    } catch (error) {
        button.disabled = false;

        if (error.status === 404) {
            // האירוע כבר לא קיים – מרעננים כדי להציג את המצב העדכני
            await loadAdminEvents();
            showErrorDialog(
                "האירוע כבר לא קיים במערכת.",
                "לא ניתן למחוק את האירוע"
            );
            return;
        }

        showErrorDialog(error.message, "לא ניתן למחוק את האירוע");
    }
}

adminEventsPreviousPage.addEventListener("click", async () => {
    if (adminEventsCurrentPage > 1) {
        adminEventsCurrentPage--;
        await loadAdminEvents();
    }
});

adminEventsNextPage.addEventListener("click", async () => {
    adminEventsCurrentPage++;
    await loadAdminEvents();
});



// =====================================
// מסך הניהול – כרטיסי סיכום
// =====================================

const adminUsersCount = document.getElementById("adminUsersCount");
const adminEventsCount = document.getElementById("adminEventsCount");

function setAdminStat(element, value) {
    element.textContent = value != null && Number.isFinite(Number(value))
        ? Number(value).toLocaleString("he-IL")
        : "–";
}

function getTotalCount(result) {
    if (Array.isArray(result)) {
        return result.length;
    }

    return result?.totalCount ?? result?.TotalCount;
}

// טעינת שני המספרים במקביל; כשל – "–" בלי חלון שגיאה
async function loadAdminStats() {
    adminUsersCount.textContent = "…";
    adminEventsCount.textContent = "…";

    await Promise.all([
        getAdminUsers(1, 1)
            .then(result => setAdminStat(adminUsersCount, getTotalCount(result)))
            .catch(() => { adminUsersCount.textContent = "–"; }),

        getAdminEvents(1, 1)
            .then(result => setAdminStat(adminEventsCount, getTotalCount(result)))
            .catch(() => { adminEventsCount.textContent = "–"; })
    ]);
}
