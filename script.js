"use strict";

/* =========================================================
   RADIANTWAVES MEDIA NIGERIA LTD
   NEWSROOM WEBSITE JAVASCRIPT
   Version 6002
   ========================================================= */

const CONFIG = {
    NEWS_FILE: "./news.json",
    CONTACT_EMAIL: "info@radiantwavesmedia.com",
    REFRESH_INTERVAL: 0
};

const CATEGORY_TARGETS = {
    world: "world-news",
    usa: "usa-news",
    europe: "europe-news",
    africa: "africa-news",
    nigeria: "nigeria-news",
    asia: "asia-news",
    business: "business-news",
    technology: "technology-news",
    editorial: "editorial-news",
    analysis: "analysis-news",
    factcheck: "fact-check-news",
    beyondstatement: "beyond-statement-news"
};

let newsroomData = null;
let allArticles = [];

/* =========================================================
   GENERAL HELPERS
   ========================================================= */

function getElement(id) {
    return document.getElementById(id);
}

function cleanText(value, fallback = "") {
    if (value === null || value === undefined) return fallback;

    if (typeof value === "string" || typeof value === "number") {
        return String(value).trim();
    }

    return fallback;
}

function escapeHTML(value) {
    return cleanText(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function safeUrl(value) {
    const url = cleanText(value);

    if (!url) return "";

    try {
        const parsed = new URL(url, window.location.href);

        if (
            parsed.protocol === "https:" ||
            parsed.protocol === "http:" ||
            parsed.protocol === "mailto:"
        ) {
            return parsed.href;
        }
    } catch (error) {
        return "";
    }

    return "";
}

function safeImage(value) {
    const image = cleanText(value);

    if (!image) return "";

    // Resolve local image files from the website root, not the current page path.
    // This prevents broken images when visitors open nested pages or routes.
    if (
        image.startsWith("assets/") ||
        image.startsWith("./assets/") ||
        image.startsWith("images/") ||
        image.startsWith("./images/") ||
        image === "logo.png" ||
        image.startsWith("./logo.png")
    ) {
        return "/" + image.replace(/^\.\//, "");
    }

    return safeUrl(image);
}

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return cleanText(value);
    }

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function getFirstValue(object, fields, fallback = "") {
    if (!object || typeof object !== "object") return fallback;

    for (const field of fields) {
        const value = object[field];

        if (
            value !== undefined &&
            value !== null &&
            value !== ""
        ) {
            return value;
        }
    }

    return fallback;
}

function getArray(value) {
    if (Array.isArray(value)) return value;

    if (value && typeof value === "object") {
        return [value];
    }

    return [];
}

/* =========================================================
   CATEGORY RECOGNITION
   ========================================================= */

function normaliseCategory(value) {
    const original = cleanText(value).toLowerCase();

    if (!original) return "";

    const category = original
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]/g, "");

    const aliases = {
        uk: "europe",
        britain: "europe",
        british: "europe",
        unitedkingdom: "europe",
        europeanunion: "europe",
        eu: "europe",
        france: "europe",
        germany: "europe",
        canada: "world",
        australia: "world",
        newzealand: "world",
        nigerianpolitics: "nigeria",
        tech: "technology",
        artificialintelligence: "technology",
        factcheck: "factcheck",
        factchecking: "factcheck",
        beyondthestatement: "beyondstatement",
        leaderswatch: "beyondstatement",
        editorialopinion: "editorial"
    };

    if (aliases[category]) {
        return aliases[category];
    }

    if (
        category.includes("nigeria") ||
        category.includes("nigerian")
    ) {
        return "nigeria";
    }

    if (
        category.includes("usa") ||
        category.includes("unitedstates") ||
        category.includes("america") ||
        category.includes("uspolitics")
    ) {
        return "usa";
    }

    if (
        category.includes("europe") ||
        category.includes("european") ||
        category.includes("france") ||
        category.includes("germany") ||
        category.includes("britain") ||
        category.includes("british") ||
        category.includes("unitedkingdom")
    ) {
        return "europe";
    }

    if (
        category.includes("africa") ||
        category.includes("southafrica") ||
        category.includes("kenya") ||
        category.includes("ghana") ||
        category.includes("uganda") ||
        category.includes("senegal") ||
        category.includes("ethiopia")
    ) {
        return "africa";
    }

    if (
        category.includes("asia") ||
        category.includes("china") ||
        category.includes("india") ||
        category.includes("japan") ||
        category.includes("korea") ||
        category.includes("pakistan")
    ) {
        return "asia";
    }

    if (
        category.includes("technology") ||
        category.includes("digital") ||
        category.includes("artificialintelligence") ||
        category.includes("innovation")
    ) {
        return "technology";
    }

    if (category.includes("business")) return "business";
    if (category.includes("editorial")) return "editorial";
    if (category.includes("analysis")) return "analysis";

    if (
        category.includes("factcheck") ||
        category.includes("factchecking")
    ) {
        return "factcheck";
    }

    if (
        category.includes("beyondstatement") ||
        category.includes("leaderswatch")
    ) {
        return "beyondstatement";
    }

    if (category.includes("world")) return "world";

    return category;
}

/* =========================================================
   SAFE CONTENT RENDERING
   ========================================================= */

function renderParagraphs(value) {
    if (!value) return "";

    const paragraphs = Array.isArray(value)
        ? value
        : String(value).split(/\n+/);

    return paragraphs
        .filter(Boolean)
        .map(paragraph => `<p>${escapeHTML(paragraph)}</p>`)
        .join("");
}

function renderSection(title, content) {
    if (!content) return "";

    return `
        <div class="article-detail-section">
            <h4>${escapeHTML(title)}</h4>
            ${renderParagraphs(content)}
        </div>
    `;
}

function renderSources(item) {
    const sources = getArray(item.sources);

    if (!sources.length && item.source) {
        sources.push({
            name: item.source,
            url: item.url
        });
    }

    if (!sources.length) return "";

    const links = sources.map(source => {
        if (typeof source === "string") {
            return `<li>${escapeHTML(source)}</li>`;
        }

        const name = getFirstValue(
            source,
            ["name", "title", "publisher"],
            "Source"
        );

        const url = safeUrl(
            getFirstValue(source, ["url", "link"], "")
        );

        if (!url) {
            return `<li>${escapeHTML(name)}</li>`;
        }

        return `
            <li>
                <a href="${escapeHTML(url)}"
                   target="_blank"
                   rel="noopener noreferrer">
                    ${escapeHTML(name)}
                </a>
            </li>
        `;
    }).join("");

    return `
        <div class="article-sources">
            <h4>Sources and further reading</h4>
            <ul>${links}</ul>
        </div>
    `;
}

function renderPresenterScript(item) {
    const script = getFirstValue(
        item,
        ["presenterScript", "script", "broadcastScript"],
        ""
    );

    if (!script) return "";

    return `
        <div class="presenter-script">
            <h4>Presenter's Script</h4>
            ${renderParagraphs(script)}
        </div>
    `;
}

/* =========================================================
   NEWS CARD RENDERING
   ========================================================= */

function renderNewsCard(item, options = {}) {
    if (!item || typeof item !== "object") return "";

    const title = getFirstValue(
        item,
        ["title", "headline"],
        "Untitled report"
    );

    const category = getFirstValue(
        item,
        ["category", "section"],
        "News"
    );

    const summary = getFirstValue(
        item,
        ["summary", "description", "intro", "excerpt"],
        ""
    );

    const image = safeImage(
        getFirstValue(item, ["image", "imageUrl", "thumbnail"], "")
    );

    const imageCaption = getFirstValue(
        item,
        ["imageCaption", "caption"],
        ""
    );

    const imageAlt = getFirstValue(
        item,
        ["imageAlt", "alt"],
        title
    );

    const date = getFirstValue(
        item,
        ["date", "publishedAt", "updated"],
        ""
    );

    const sourceUrl = safeUrl(
        getFirstValue(item, ["url", "link", "sourceUrl"], "")
    );

    const whyItMatters = getFirstValue(
        item,
        ["whyItMatters", "significance"],
        ""
    );

    const background = getFirstValue(
        item,
        ["background", "context"],
        ""
    );

    const report = getFirstValue(
        item,
        ["content", "body", "report", "fullReport"],
        ""
    );

    const nextSteps = getFirstValue(
        item,
        ["whatHappensNext", "nextSteps"],
        ""
    );

    const perspective = getFirstValue(
        item,
        ["radiantWavesView", "analysis", "ourView"],
        ""
    );

    const hasDetails =
        report ||
        background ||
        whyItMatters ||
        nextSteps ||
        perspective ||
        item.presenterScript ||
        item.script ||
        item.sources;

    const detailsId = "article-" +
        Math.random().toString(36).slice(2, 11);

    const imageHTML = image
        ? `
            <div class="news-card-image">
                <img src="${escapeHTML(image)}"
                     alt="${escapeHTML(imageAlt)}"
                     loading="lazy"
                     onerror="this.parentElement.classList.add('image-unavailable'); this.parentElement.setAttribute('data-fallback', 'Photograph unavailable'); this.remove()">
            </div>
            ${imageCaption ? `<p class="image-caption">${escapeHTML(imageCaption)}</p>` : ""}
        `
        : "";

    const sourceHTML = sourceUrl
        ? `
            <a class="source-link"
               href="${escapeHTML(sourceUrl)}"
               target="_blank"
               rel="noopener noreferrer">
                Read source
            </a>
        `
        : "";

    const detailsHTML = hasDetails
        ? `
            <div class="article-expanded-content" id="${detailsId}">
                ${renderSection("Full report", report)}
                ${renderSection("Background and context", background)}
                ${renderSection("Why this matters", whyItMatters)}
                ${renderSection("What happens next?", nextSteps)}
                ${renderSection("RadiantWaves Perspective", perspective)}
                ${renderPresenterScript(item)}
                ${renderSources(item)}
            </div>

            <button class="read-more-button"
                    type="button"
                    aria-expanded="false"
                    aria-controls="${detailsId}">
                Read full report
            </button>
        `
        : "";

    return `
        <article class="news-card">
            ${imageHTML}

            <div class="card-content">
                <span class="news-category">
                    ${escapeHTML(category)}
                </span>

                <h3>${escapeHTML(title)}</h3>

                ${date ? `
                    <div class="story-meta">
                        ${escapeHTML(formatDate(date))}
                    </div>
                ` : ""}

                ${summary ? `
                    <p>${escapeHTML(summary)}</p>
                ` : ""}

                ${detailsHTML}
                ${sourceHTML}
            </div>
        </article>
    `;
}

function renderCardCollection(containerId, items, emptyMessage) {
    const container = getElement(containerId);

    if (!container) return;

    const validItems = getArray(items).filter(item =>
        item && typeof item === "object"
    );

    if (!validItems.length) {
        container.innerHTML = `
            <p class="empty-news-message">
                ${escapeHTML(
                    emptyMessage || "No verified update added yet."
                )}
            </p>
        `;
        return;
    }

    container.innerHTML = validItems
        .map(item => renderNewsCard(item))
        .join("");
}

/* =========================================================
   CATEGORY AND REGIONAL NEWS
   ========================================================= */

function collectArticles(data) {
    const collections = [
        { name: "articles", category: "" },
        { name: "topStories", category: "" },
        { name: "worldNews", category: "world" },
        { name: "usaNews", category: "usa" },
        { name: "europeNews", category: "europe" },
        { name: "africaNews", category: "africa" },
        { name: "nigeriaNews", category: "nigeria" },
        { name: "asiaNews", category: "asia" },
        { name: "businessNews", category: "business" },
        { name: "technologyNews", category: "technology" },
        { name: "editorial", category: "editorial" },
        { name: "analysis", category: "analysis" },
        { name: "factCheck", category: "factcheck" },
        { name: "beyondStatement", category: "beyondstatement" }
    ];

    const combined = [];

    collections.forEach(collection => {
        const items = getArray(data[collection.name]);

        items.forEach(item => {
            if (!item || typeof item !== "object") return;

            const originalCategory = getFirstValue(
                item,
                ["category", "section"],
                ""
            );

            const recognisedCategory = normaliseCategory(
                originalCategory
            );

            const finalCategory = CATEGORY_TARGETS[recognisedCategory]
                ? recognisedCategory
                : collection.category;

            combined.push({
                ...item,
                _rwCategory: finalCategory
            });
        });
    });

    const seen = new Set();

    return combined.filter(item => {
        const identity = [
            cleanText(item.title || item.headline).toLowerCase(),
            cleanText(item.url || item.link).toLowerCase()
        ].join("|");

        if (identity === "|") return false;
        if (seen.has(identity)) return false;

        seen.add(identity);
        return true;
    });
}

function renderCategories(data) {
    allArticles = collectArticles(data);

    Object.entries(CATEGORY_TARGETS).forEach(([category, target]) => {
        const matching = allArticles.filter(item => {
            const itemCategory = item._rwCategory ||
                normaliseCategory(
                    item.category || item.section || ""
                );

            return itemCategory === category;
        });

        renderCardCollection(
            target,
            matching,
            "No verified " + category + " update added yet."
        );
    });
}

/* =========================================================
   FEATURED AND TOP STORIES
   ========================================================= */

function renderFeatured(data) {
    const container = getElement("featured-news");

    if (!container) return;

    const featured = data.featured;

    if (!featured) {
        container.innerHTML =
            `<p class="empty-news-message">No featured report selected yet.</p>`;
        return;
    }

    container.innerHTML = renderNewsCard(featured, {
        featured: true
    });
}

function renderTopStories(data) {
    renderCardCollection(
        "top-stories-container",
        data.topStories,
        "No verified top stories have been added yet."
    );
}

/* =========================================================
   HERO
   ========================================================= */

function renderHero(data) {
    const hero = data.hero || {};

    const title = getFirstValue(
        hero,
        ["title"],
        data.headline || "Gateway to Your World News"
    );

    const description = getFirstValue(
        hero,
        ["description"],
        data.intro || ""
    );

    const titleElement = getElement("hero-title");

    // Correct HTML ID: hero-desc
    const descriptionElement =
        getElement("hero-desc") ||
        getElement("hero-description");

    const dateElement = getElement("hero-date");

    if (titleElement) {
        titleElement.textContent = title;
    }

    if (descriptionElement) {
        descriptionElement.textContent = description;
    }

    if (dateElement) {
        dateElement.textContent =
            [data.edition, data.date, data.editionTime]
                .filter(Boolean)
                .join(" | ");
    }

    const marquee = getElement("hero-marquee");

    if (marquee) {
        marquee.textContent = cleanText(hero.marquee);
    }

    const videoSource = getElement("video-source");
    const heroVideo = getElement("heroVideo");

    if (hero.video && videoSource && heroVideo) {
        const videoPath = safeImage(hero.video);

        if (videoPath) {
            videoSource.src = videoPath;
            heroVideo.load();
        }
    }

    const heroImage = getElement("hero-image");

    if (heroImage && hero.image) {
        heroImage.src = safeImage(hero.image);
    }
}

/* =========================================================
   BREAKING NEWS — CONTINUOUS MOVING TICKER
   ========================================================= */

function renderBreaking(data) {
    const originalContainer = getElement("breaking-ticker");

    if (!originalContainer) return;

    const breaking = getArray(data.breaking);

    const headlines = breaking
        .map(item => {
            if (typeof item === "string") {
                return cleanText(item);
            }

            return cleanText(
                getFirstValue(
                    item,
                    ["title", "headline", "text"],
                    ""
                )
            );
        })
        .filter(Boolean);

    const viewport = originalContainer.closest(".ticker-viewport") ||
        originalContainer.parentElement;

    if (!viewport) return;

    // Remove any old ticker track before rebuilding it.
    const oldTrack = viewport.querySelector(".ticker-track");

    if (oldTrack) {
        oldTrack.remove();
    }

    const track = document.createElement("div");
    track.className = "ticker-track";

    const sequenceOne = document.createElement("div");
    sequenceOne.className = "ticker";

    const sequenceTwo = document.createElement("div");
    sequenceTwo.className = "ticker";
    sequenceTwo.setAttribute("aria-hidden", "true");

    const messages = headlines.length
        ? headlines
        : [
            "RadiantWaves Media — Connecting You to the World's Most Important Stories."
        ];

    function populateSequence(sequence) {
        messages.forEach((headline, index) => {
            const item = document.createElement("span");
            item.className = "ticker-item";
            item.textContent = headline;

            sequence.appendChild(item);

            if (index < messages.length - 1) {
                const separator = document.createElement("span");
                separator.className = "ticker-separator";
                separator.textContent = " ◆ ";
                separator.setAttribute("aria-hidden", "true");
                sequence.appendChild(separator);
            }
        });
    }

    populateSequence(sequenceOne);
    populateSequence(sequenceTwo);

    track.appendChild(sequenceOne);
    track.appendChild(sequenceTwo);

    // Replace the old ticker element with the animated track.
    originalContainer.replaceWith(track);

    // Ensure the ticker starts at the beginning after each edition loads.
    track.style.animation = "none";
    void track.offsetWidth;
    // Set a comfortable reading speed based on the actual headline length.
    // 26 pixels per second prevents long breaking-news feeds from racing past.
    const tickerSpeed = 26;
    const travelWidth = sequenceOne.scrollWidth;
    const durationSeconds = Math.max(90, Math.ceil(travelWidth / tickerSpeed));
    track.style.animation = `rw-ticker-scroll ${durationSeconds}s linear infinite`;

    // Respect visitors who request reduced motion.
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        track.style.animation = "none";
    }
}

/* =========================================================
   NEWSROOM SUMMARY AND EDITORIAL NOTE
   ========================================================= */

function renderSummary(data) {
    const summary = getElement("morning-summary");
    const editorial = getElement("editorial-note");

    if (summary) {
        const value = getFirstValue(
            data,
            ["morningSummary", "newsSummary"],
            ""
        );

        summary.innerHTML = value
            ? renderParagraphs(value)
            : "<p>No newsroom summary has been added yet.</p>";
    }

    if (editorial) {
        const value = getFirstValue(
            data,
            ["editorialNote", "editorialMessage"],
            ""
        );

        editorial.innerHTML = value
            ? renderParagraphs(value)
            : "<p>No editorial note has been added yet.</p>";
    }
}

/* =========================================================
   PUBLIC INTEREST FEATURE
   ========================================================= */

function renderPublicInterestFeature(data) {
    const container = getElement("public-interest-feature");

    if (!container) return;

    const feature = data.publicInterestFeature ||
        data.publicInterest ||
        data.featuredPublicInterest;

    if (!feature) {
        container.innerHTML =
            "<p>No public-interest feature has been added yet.</p>";
        return;
    }

    const featureHTML = renderNewsCard(feature);

    const questions = getArray(feature.keyQuestions);

    const questionsHTML = questions.length
        ? `
            <div class="public-interest-questions">
                <h4>Key questions for the public</h4>
                <ul>
                    ${questions.map(question =>
                        `<li>${escapeHTML(question)}</li>`
                    ).join("")}
                </ul>
            </div>
        `
        : "";

    container.innerHTML = featureHTML + questionsHTML;
}

/* =========================================================
   TECHNOLOGY AND INNOVATION
   ========================================================= */

function renderTechnologyInnovation(data) {
    const container = getElement("technology-innovation");

    if (!container) return;

    const technologyItems = getArray(data.technologyInnovation);
    const innovationItems = getArray(data.innovation);

    const combined = [
        ...technologyItems,
        ...innovationItems
    ];

    const seen = new Set();

    const items = combined.filter(item => {
        if (!item || typeof item !== "object") return false;

        const identity = [
            cleanText(item.title || item.headline).toLowerCase(),
            cleanText(item.url || item.link).toLowerCase()
        ].join("|");

        if (identity === "|") return false;
        if (seen.has(identity)) return false;

        seen.add(identity);
        return true;
    });

    if (!items.length) {
        container.innerHTML =
            "<p>No verified innovation update added yet.</p>";
        return;
    }

    container.innerHTML = items
        .map(item => renderNewsCard(item))
        .join("");
}

/* =========================================================
   LEADERS WATCH
   ========================================================= */

function renderLeaders(data) {
    const container = getElement("leaders-grid");

    if (!container) return;

    const leadersData = data.leadersWatch || {};
    const leaders = getArray(leadersData.leaders);

    if (!leaders.length) {
        container.innerHTML =
            "<p>No verified Leaders Watch update added yet.</p>";
        return;
    }

    container.innerHTML = leaders.map(leader => {
        const name = getFirstValue(
            leader,
            ["name", "leader"],
            "Leader"
        );

        const role = getFirstValue(
            leader,
            ["role", "position", "title"],
            ""
        );

        const country = getFirstValue(
            leader,
            ["country"],
            ""
        );

        const headline = getFirstValue(
            leader,
            ["headline", "title"],
            ""
        );

        const update = getFirstValue(
            leader,
            ["report", "content", "body", "update", "summary", "description"],
            ""
        );

        const statement = getFirstValue(
            leader,
            ["statement", "quote", "remark", "whatTheySaid"],
            ""
        );

        const background = getFirstValue(
            leader,
            ["background", "context"],
            ""
        );

        const implications = getFirstValue(
            leader,
            ["implications", "whyItMatters"],
            ""
        );

        const response = getFirstValue(
            leader,
            ["radiantWavesView", "analysis", "ourView"],
            ""
        );

        const script = getFirstValue(
            leader,
            ["presenterScript", "script"],
            ""
        );

        const image = safeImage(
            getFirstValue(leader, ["image", "photo"], "")
        );

        const source = safeUrl(
            getFirstValue(leader, ["url", "sourceUrl"], "")
        );

        return `
            <article class="leader-card">
                ${image ? `
                    <img class="leader-photo"
                         src="${escapeHTML(image)}"
                         alt="${escapeHTML(name)}"
                         loading="lazy"
                         onerror="this.parentElement.classList.add('image-unavailable'); this.parentElement.setAttribute('data-fallback', 'Photograph unavailable'); this.remove()">
                ` : ""}

                <div class="leader-card-content">
                    <h3 class="leader-name">
                        ${escapeHTML(name)}
                    </h3>

                    <p class="leader-role">
                        ${escapeHTML(role)}
                        ${country ? " | " + escapeHTML(country) : ""}
                    </p>

                    ${headline ? `
                        <h4 class="leader-headline">
                            ${escapeHTML(headline)}
                        </h4>
                    ` : ""}

                    ${leader.status ? `
                        <p class="leader-status">
                            ${escapeHTML(leader.status)}
                        </p>
                    ` : ""}

                    ${statement ? `
                        <div class="leader-statement">
                            <h4>Statement or public position</h4>
                            ${renderParagraphs(statement)}
                        </div>
                    ` : ""}

                    ${renderSection("Latest report", update)}
                    ${renderSection("Background", background)}
                    ${renderSection("Why it matters", implications)}
                    ${renderSection("RadiantWaves Perspective", response)}
                    ${renderSection("Presenter's Script", script)}

                    ${source ? `
                        <a class="source-link"
                           href="${escapeHTML(source)}"
                           target="_blank"
                           rel="noopener noreferrer">
                            View source
                        </a>
                    ` : ""}
                </div>
            </article>
        `;
    }).join("");
}

/* =========================================================
   ELECTION WATCH
   ========================================================= */

function renderElectionWatch(data) {
    const container = getElement("election-watch-news");

    if (!container) return;

    const items = getArray(data.electionWatch);

    if (!items.length) {
        container.innerHTML =
            "<p>No verified election update added yet.</p>";
        return;
    }

    container.innerHTML = items
        .map(item => renderNewsCard(item))
        .join("");
}

/* =========================================================
   BREAKING NEWS HISTORY
   ========================================================= */

function renderHistory(data) {
    const container = getElement("history-container");

    if (!container) return;

    const history = getArray(data.breakingHistory);

    if (!history.length) {
        container.innerHTML =
            "<p>No archived breaking news has been added yet.</p>";
        return;
    }

    container.innerHTML = history.map(item => {
        const title = getFirstValue(
            item,
            ["title", "headline"],
            "News update"
        );

        const date = getFirstValue(item, ["date"], "");

        const summary = getFirstValue(
            item,
            ["summary", "description"],
            ""
        );

        return `
            <article class="history-item">
                <h3>${escapeHTML(title)}</h3>
                ${date ? `<p>${escapeHTML(formatDate(date))}</p>` : ""}
                ${summary ? `<p>${escapeHTML(summary)}</p>` : ""}
            </article>
        `;
    }).join("");
}

/* =========================================================
   OPPORTUNITIES — VERIFIED JOBS, SCHOLARSHIPS AND TRAINING
   ========================================================= */

function renderOpportunities(data) {
    const container = getElement("opportunities-container");

    if (!container) return;

    const opportunities = getArray(data.opportunities)
        .filter(item => item && typeof item === "object");

    if (!opportunities.length) {
        container.innerHTML = `
            <div class="opportunity-empty">
                <span class="opportunity-type">EDITORIALLY VERIFIED LISTINGS</span>
                <h3>New opportunities are being prepared</h3>
                <p>We will publish vacancies, scholarships, grants, internships and training programmes here after checking the provider and application details. No unverified listing is presented as an active opportunity.</p>
                <a href="mailto:support@radiantwavesmedia.com?subject=Opportunity%20Listing%20Submission">Submit an opportunity for review</a>
            </div>
        `;
        return;
    }

    container.innerHTML = opportunities.map(item => {
        const title = getFirstValue(item, ["title", "name"], "Opportunity");
        const type = getFirstValue(item, ["type", "category"], "Opportunity");
        const organisation = getFirstValue(item, ["organisation", "organization", "provider"], "");
        const location = getFirstValue(item, ["location", "country"], "");
        const description = getFirstValue(item, ["description", "summary"], "");
        const eligibility = getFirstValue(item, ["eligibility", "whoCanApply"], "");
        const deadline = getFirstValue(item, ["deadline", "closingDate"], "");
        const verified = getFirstValue(item, ["dateVerified", "verifiedAt"], "");
        const applicationUrl = safeUrl(getFirstValue(item, ["applicationUrl", "url", "link"], ""));
        const status = getFirstValue(item, ["status"], "Check provider website");

        return `
            <article class="opportunity-card">
                <div class="opportunity-card-top">
                    <span class="opportunity-type">${escapeHTML(type)}</span>
                    <span class="opportunity-status">${escapeHTML(status)}</span>
                </div>
                <h3>${escapeHTML(title)}</h3>
                ${organisation ? `<p class="opportunity-provider">${escapeHTML(organisation)}</p>` : ""}
                ${location ? `<p><strong>Location:</strong> ${escapeHTML(location)}</p>` : ""}
                ${description ? `<p>${escapeHTML(description)}</p>` : ""}
                ${eligibility ? `<p><strong>Eligibility:</strong> ${escapeHTML(eligibility)}</p>` : ""}
                ${deadline ? `<p><strong>Deadline:</strong> ${escapeHTML(formatDate(deadline))}</p>` : ""}
                ${verified ? `<p class="opportunity-verified">Details checked: ${escapeHTML(formatDate(verified))}</p>` : ""}
                ${applicationUrl ? `<a class="opportunity-link" href="${escapeHTML(applicationUrl)}" target="_blank" rel="noopener noreferrer">Official application / details</a>` : `<p class="opportunity-no-link">Official application link pending verification.</p>`}
            </article>
        `;
    }).join("");
}

/* =========================================================
   ARCHIVES
   ========================================================= */

function renderArchives(data) {
    const container = getElement("archive-container");

    if (!container) return;

    const archives = getArray(data.archives);

    if (!archives.length) {
        container.innerHTML =
            "<p>No previous editions have been added yet.</p>";
        return;
    }

    container.innerHTML = archives.map(archive => {
        const title = getFirstValue(
            archive,
            ["title", "edition"],
            "Previous edition"
        );

        const date = getFirstValue(archive, ["date"], "");

        const url = safeUrl(
            getFirstValue(archive, ["url", "link"], "")
        );

        return `
            <article class="archive-item">
                <h3>${escapeHTML(title)}</h3>
                ${date ? `<p>${escapeHTML(formatDate(date))}</p>` : ""}
                ${url ? `
                    <a href="${escapeHTML(url)}"
                       target="_blank"
                       rel="noopener noreferrer">
                        View edition
                    </a>
                ` : ""}
            </article>
        `;
    }).join("");
}

/* =========================================================
   THOUGHT FOR TODAY AND BIG QUESTION
   ========================================================= */

function getEditorialText(value, fields) {
    if (typeof value === "string" || typeof value === "number") {
        return cleanText(value);
    }

    if (value && typeof value === "object") {
        return cleanText(
            getFirstValue(value, fields, "")
        );
    }

    return "";
}

function renderQuestionAndQuote(data) {
    const question = getElement("big-question");
    const quote = getElement("quote-of-the-day");

    if (question) {
        const questionData = getFirstValue(
            data,
            ["todaysBigQuestion", "bigQuestion"],
            ""
        );

        const questionText = getEditorialText(
            questionData,
            ["question", "content", "title"]
        );

        question.textContent = questionText ||
            "What questions should the public be asking about today's news?";
    }

    if (quote) {
        const quoteData = getFirstValue(
            data,
            ["thoughtForToday", "quoteOfTheDay"],
            ""
        );

        const quoteText = getEditorialText(
            quoteData,
            ["content", "quote", "thought", "text", "title"]
        );

        quote.textContent = quoteText ||
            "A well-informed society is better equipped to question, understand and shape its future.";
    }
}

/* =========================================================
   SPONSORED ADVERTISEMENTS
   ========================================================= */

function renderAdverts(data) {
    const supplied = getArray(data && data.sponsoredAdverts)
        .filter(advert => advert && String(advert.status || "active").toLowerCase() !== "inactive");

    const placements = data && data.advertPlacements && typeof data.advertPlacements === "object"
        ? data.advertPlacements : {};

    const homepageConfigured = placements.homepage && typeof placements.homepage === "object"
        ? placements.homepage : null;
    const breakerConfigured = placements.inBreaker && typeof placements.inBreaker === "object"
        ? placements.inBreaker : null;

    const homepageAds = supplied.filter(advert => {
        const placement = cleanText(advert.placement).toLowerCase();
        return !placement || placement === "homepage" || placement === "sponsored";
    });
    const inBreakerAd = supplied.find(advert => {
        const placement = cleanText(advert.placement).toLowerCase();
        return placement === "in-breaker" || placement === "inbreaker" || placement === "breaking";
    }) || breakerConfigured;

    const homepageFallback = {
        id: "ad001",
        title: "Discover Quality Spices",
        description: "Explore quality spices and ingredients for your kitchen. Discover products for everyday cooking and special meals.",
        image: "assets/spices.jpeg",
        placement: "homepage",
        status: "active"
    };
    const breakerFallback = {
        id: "ad002",
        title: "Stonebreaker",
        description: "Discover more about Stonebreaker products and explore the available product range.",
        image: "assets/stonebreaker.jpeg",
        placement: "in-breaker",
        status: "active"
    };

    const homepageCards = homepageAds.length
        ? homepageAds
        : (homepageConfigured ? [homepageConfigured] : [homepageFallback]);

    const section = getElement("sponsored-adverts-section");
    const list = getElement("sponsored-adverts");

    if (list) {
        list.innerHTML = homepageCards.map(advert => {
            const title = getFirstValue(advert, ["title", "name"], "Sponsored");
            const description = getFirstValue(advert, ["description", "summary"], "");
            const image = safeImage(advert.image) || "assets/spices.jpeg";
            const url = safeUrl(advert.url || advert.link);
            return `<article class="advert-card">
                <span class="advert-label">Sponsored</span>
                <img src="${escapeHTML(image)}" alt="${escapeHTML(title)}" loading="eager" onerror="this.onerror=null;this.src='./assets/spices.jpeg';this.style.display='block'">
                <h3>${escapeHTML(title)}</h3><p>${escapeHTML(description)}</p>
                ${url ? `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">Learn more</a>` : ""}
            </article>`;
        }).join("");
        list.style.display = "grid";
        list.style.visibility = "visible";
    }
    if (section) {
        section.hidden = false;
        section.style.display = "block";
        section.style.visibility = "visible";
    }

    const inBreakerSection = getElement("in-breaker-advert-section");
    const inBreakerContainer = getElement("in-breaker-advert");
    if (inBreakerSection && inBreakerContainer) {
        const advert = inBreakerAd || breakerFallback;
        const title = getFirstValue(advert, ["title", "name"], "Sponsored");
        const description = getFirstValue(advert, ["description", "summary"], "");
        const image = safeImage(advert.image) || "assets/stonebreaker.jpeg";
        const url = safeUrl(advert.url || advert.link);
        inBreakerContainer.innerHTML = `<article class="in-breaker-advert-card">
            <img src="${escapeHTML(image)}" alt="${escapeHTML(title)}" loading="eager" onerror="this.onerror=null;this.src='./assets/stonebreaker.jpeg';this.style.display='block'">
            <div class="in-breaker-advert-copy"><span class="advert-label">SPONSORED</span>
            <h3>${escapeHTML(title)}</h3><p>${escapeHTML(description)}</p>
            ${url ? `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">Learn more</a>` : ""}</div>
        </article>`;
        inBreakerSection.hidden = false;
        inBreakerSection.style.display = "block";
        inBreakerSection.style.visibility = "visible";
    }
}

/* =========================================================
   CONTACT FORM
   ========================================================= */

function initialiseContactForm() {
    // The current HTML uses advert-request-form and its own
    // mailto action. Leave that existing form behaviour intact.
    const form = getElement("contact-form");

    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = cleanText(
            getElement("contact-name")?.value
        );

        const email = cleanText(
            getElement("contact-email")?.value
        );

        const subject = cleanText(
            getElement("contact-subject")?.value
        );

        const message = cleanText(
            getElement("contact-message")?.value
        );

        if (!name || !email || !message) {
            alert("Please complete your name, email and message.");
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            alert("Please enter a valid email address.");
            return;
        }

        const mailSubject = encodeURIComponent(
            subject || "Website enquiry"
        );

        const mailBody = encodeURIComponent(
            "Name: " + name +
            "\nEmail: " + email +
            "\n\nMessage:\n" + message
        );

        window.location.href =
            "mailto:" + CONFIG.CONTACT_EMAIL +
            "?subject=" + mailSubject +
            "&body=" + mailBody;
    });
}

/* =========================================================
   STUDIO VIDEO CONTROLS — FIXED
   ========================================================= */

function initialiseVideoControls() {
    const video = getElement("heroVideo");
    const soundButton = getElement("sound-button");
    const source = getElement("video-source");

    if (!video || !source) return;

    const videoPaths = [
        "./assets/video1.mp4",
        "./assets/video2.mp4",
        "./assets/video3.mp4"
    ];

    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    function playVideo() {
        const playPromise = video.play();

        if (
            playPromise &&
            typeof playPromise.catch === "function"
        ) {
            playPromise.catch(error => {
                console.info(
                    "Video playback is waiting for browser permission:",
                    error
                );
            });
        }
    }

    function updateSoundButton() {
        if (!soundButton) return;

        soundButton.textContent = video.muted
            ? "Turn sound on"
            : "Mute video";

        soundButton.setAttribute(
            "aria-label",
            video.muted ? "Turn sound on" : "Mute video"
        );
    }

    function selectVideo(path, selectedButton) {
        if (!videoPaths.includes(path)) return;

        // Set the exact path supplied by the HTML button.
        source.src = path;

        video.load();

        document.querySelectorAll("[data-video]").forEach(button => {
            const isActive = button === selectedButton;

            button.classList.toggle("is-active", isActive);
            button.setAttribute(
                "aria-pressed",
                String(isActive)
            );
        });

        // Start the selected video after loading its source.
        video.addEventListener("canplay", playVideo, {
            once: true
        });

        // Also attempt playback immediately; the canplay event
        // provides another attempt once the new source is ready.
        playVideo();
    }

    document.querySelectorAll("[data-video]").forEach(button => {
        const path = button.getAttribute("data-video");

        button.setAttribute(
            "aria-pressed",
            String(path === source.getAttribute("src"))
        );

        button.addEventListener("click", () => {
            selectVideo(path, button);
        });
    });

    if (soundButton) {
        updateSoundButton();

        soundButton.addEventListener("click", () => {
            video.muted = !video.muted;
            updateSoundButton();

            if (video.paused) {
                playVideo();
            }
        });
    }

    // Start the initial video muted. Some browsers restrict autoplay.
    playVideo();
}

/* =========================================================
   MOBILE NAVIGATION — CORRECTED HTML ID
   ========================================================= */

function initialiseNavigation() {
    const toggle = getElement("nav-toggle");

    // Correct HTML ID: nav-menu
    const navigation =
        getElement("nav-menu") ||
        getElement("main-nav");

    if (!toggle || !navigation) return;

    toggle.addEventListener("click", () => {
        const isOpen = navigation.classList.toggle("active");

        toggle.setAttribute("aria-expanded", String(isOpen));

        toggle.setAttribute(
            "aria-label",
            isOpen ? "Close navigation" : "Open navigation"
        );
    });

    navigation.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navigation.classList.remove("active");
            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-label", "Open navigation");
        });
    });
}

/* =========================================================
   READ FULL REPORT BUTTONS
   ========================================================= */

function initialiseReadMore() {
    document.addEventListener("click", event => {
        const button = event.target.closest(".read-more-button");

        if (!button) return;

        const targetId = button.getAttribute("aria-controls");
        const target = targetId ? getElement(targetId) : null;

        if (!target) return;

        const isExpanded =
            button.getAttribute("aria-expanded") === "true";

        button.setAttribute(
            "aria-expanded",
            String(!isExpanded)
        );

        target.classList.toggle("is-expanded", !isExpanded);

        button.textContent = isExpanded
            ? "Read full report"
            : "Show less";
    });
}

/* =========================================================
   RADIANTWAVES FLIGHT SEARCH — PROVIDER-READY
   ========================================================= */
function initialiseFlightSearch() {
    const form = getElement("rw-flight-form");
    if (!form) return;
    const departure = getElement("flight-departure");
    const returning = getElement("flight-return");
    const today = new Date();
    const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    departure.min = localToday;
    returning.min = localToday;
    departure.addEventListener("change", () => {
        returning.min = departure.value || localToday;
        if (returning.value && returning.value < departure.value) returning.value = "";
    });
    form.addEventListener("submit", event => {
        event.preventDefault();
        const origin = getElement("flight-origin").value.trim();
        const destination = getElement("flight-destination").value.trim();
        const depart = departure.value;
        const returnDate = returning.value;
        if (!origin || !destination || !depart || (returnDate && returnDate < depart)) {
            getElement("flight-search-message").textContent = "Please check your route and travel dates. The return date must be on or after departure.";
            return;
        }
        const passengers = getElement("flight-passengers").value;
        const cabin = getElement("flight-cabin").value;
        const route = "Flights from " + origin + " to " + destination + " on " + depart +
            (returnDate ? " returning " + returnDate : " one way") +
            " for " + passengers + " adults in " + cabin;
        const target = "https://www.google.com/travel/flights?q=" + encodeURIComponent(route);
        getElement("flight-search-message").textContent = "Opening flight options in a new tab. Compare the final price, baggage allowance, transit requirements and booking conditions before payment.";
        window.open(target, "_blank", "noopener,noreferrer");
    });
}

/* =========================================================
   COPYRIGHT YEAR
   ========================================================= */

function updateCopyrightYear() {
    const year = getElement("copyright-year");

    if (year) {
        year.textContent = new Date().getFullYear();
    }
}

/* =========================================================
   MAIN NEWSROOM RENDERER
   ========================================================= */

function renderAll(data) {
    if (!data || typeof data !== "object") {
        throw new Error("The newsroom data is not valid.");
    }

    newsroomData = data;

    // Render the two sponsored placements first so a later article-rendering
    // issue cannot prevent the adverts from appearing.
    renderAdverts(data);

    renderHero(data);
    renderBreaking(data);
    renderSummary(data);
    renderFeatured(data);
    renderTopStories(data);
    renderCategories(data);
    renderPublicInterestFeature(data);
    renderTechnologyInnovation(data);
    renderLeaders(data);
    renderElectionWatch(data);
    renderHistory(data);
    renderArchives(data);
    renderOpportunities(data);
    renderQuestionAndQuote(data);
}

/* =========================================================
   LOAD NEWS.JSON
   ========================================================= */

async function loadNews() {
    const loading = getElement("news-loading");
    const errorBox = getElement("news-error");

    if (errorBox) {
        errorBox.textContent = "";
    }

    try {
        const response = await fetch(
            CONFIG.NEWS_FILE + "?v=" + Date.now(),
            {
                method: "GET",
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error(
                "Unable to load newsroom data. HTTP " +
                response.status
            );
        }

        const data = await response.json();

        renderAll(data);

        if (loading) {
            loading.style.display = "none";
        }

    } catch (error) {
        console.error("RadiantWaves newsroom error:", error);

        if (loading) {
            loading.textContent =
                "The latest newsroom edition could not be loaded.";
        }

        if (errorBox) {
            errorBox.textContent =
                "Please refresh the page later. The newsroom team is checking the update.";
        }
    }
}

/* =========================================================
   START WEBSITE
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    initialiseNavigation();
    initialiseFlightSearch();
    initialiseVideoControls();
    initialiseContactForm();
    initialiseReadMore();
    updateCopyrightYear();

    loadNews();

    if (CONFIG.REFRESH_INTERVAL > 0) {
        setInterval(loadNews, CONFIG.REFRESH_INTERVAL);
    }
});
