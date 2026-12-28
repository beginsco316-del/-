let photoAssets = {};
async function loadPhotoAssets() {
  try {
    const r = await fetch("/data/photo-assets.json", {cache:"no-cache"});
    if (r.ok) photoAssets = await r.json();
  } catch {}
}
function showPhoto(img, path, fallback) {
  const file = photoAssets[path];
  if (typeof file === "string" && file.startsWith("/project-assets/")) {
    img.addEventListener("error", () => { img.src = fallback; }, {once:true});
    img.src = file;
  } else img.src = fallback;
}
const webpFiles = {"/project-assets/KakaoTalk_20260309_133247036_03.jpg":"/project-assets/cdc1ea1fefabeb65baa8.webp","/photo-01.png":"/project-assets/e4a741dce7ee2d1e2077.webp","/project-assets/0L9A3186 복사.jpg":"/project-assets/d9c22e4673fa415d9198.webp","/project-assets/KakaoTalk_20260415_140032639_04.jpg":"/project-assets/31d3ca13ff1d7072e098.webp","/project-assets/TGDC--146 복사.jpg":"/project-assets/b311a01431b04d54608a.webp","/project-assets/KakaoTalk_20250725_151858527_27.jpg":"/project-assets/4a7414df6c2303c23752.webp","/project-assets/KakaoTalk_20250725_151858527_26.jpg":"/project-assets/3a5d9329fd7a7a68a1cd.webp","/project-assets/0L9A3313.jpg":"/project-assets/7d0d79adfc616d4b0007.webp","/project-assets/0L9A3300.jpg":"/project-assets/18261324a35d8d473ab4.webp","/TGDC--54 복사.jpg":"/project-assets/694898e21e6b11530b10.webp","/TGDC--10 복사.jpg":"/project-assets/e45c0adf98519b3a88fc.webp","/TGDC--126 복사.jpg":"/project-assets/0d0e10815aeb7cbd3108.webp","/TGDC--143 복사.jpg":"/project-assets/d2a04523791ecdda4bfc.webp","/TGDC--146 복사.jpg":"/project-assets/b311a01431b04d54608a.webp","/TGDC--164 복사.jpg":"/project-assets/09f6a2ad21b7c97ffae0.webp","/TGDC--170 복사.jpg":"/project-assets/c4908289946f5be0059d.webp","/TGDC--178 복사.jpg":"/project-assets/ac4698cee6c9abfb11f9.webp","/TGDC--27 복사.jpg":"/project-assets/24da1de5c875b7066125.webp","/TGDC--58 복사.jpg":"/project-assets/92db01bce50f0076b32a.webp","/TGDC--76 복사.jpg":"/project-assets/d877d430980ac6c8edd3.webp","/TGDC--85 복사.jpg":"/project-assets/346e34b75191a2faf9eb.webp","/TGDC--200 복사.jpg":"/project-assets/23a762b57ef86d3f88e3.webp","/project-assets/KakaoTalk_20260425_113306328.jpg":"/project-assets/abdc3d89df43bfd4aa7f.webp","/project-assets/KakaoTalk_20260425_131005799_02.png":"/project-assets/7794b0532397d634d592.webp","/project-assets/KakaoTalk_20260415_140032639.jpg":"/project-assets/e3ce83d213e6652672ca.webp","/project-assets/KakaoTalk_20260415_140032639_09.jpg":"/project-assets/081924eddba63a7c8f56.webp","/project-assets/KakaoTalk_20250725_151858527_03.jpg":"/project-assets/c77aecd137edf1cb12ea.webp","/project-assets/KakaoTalk_20250725_151858527_01.jpg":"/project-assets/2fdbdc0a1ead7cd96712.webp","/project-assets/KakaoTalk_20250725_151858527_16.jpg":"/project-assets/334bd51255ff684e2730.webp","/project-assets/KakaoTalk_20250725_151858527_13.jpg":"/project-assets/5721b36a14a2d1865983.webp","/project-assets/0L9A3106 복사.jpg":"/project-assets/9e737178a86b1ea5e46c.webp","/project-assets/0L9A3283.jpg":"/project-assets/32b924f6e5c2d2965e64.webp","/project-assets/0L9A3251.jpg":"/project-assets/60310f2329ba067b5b6f.webp","/main-banner-site.jpg":"/project-assets/f730de04806433d44b2d.webp","/begins-logo.png":"/project-assets/47b20c50ddb3ef51c3ac.webp"};
const header = document.querySelector(".site-header");
const menuButton = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");
const contactForm = document.querySelector(".contact-form");
const lightbox = document.querySelector(".lightbox");
const lightboxImage = lightbox.querySelector("img");
const lightboxCaption = lightbox.querySelector("figcaption");
const lightboxClose = lightbox.querySelector(".lightbox-close");
const lightboxPrev = lightbox.querySelector(".lightbox-prev");
const lightboxNext = lightbox.querySelector(".lightbox-next");
const photoFeed = document.querySelector("[data-photo-feed]");
const projectGrid = document.querySelector("[data-project-grid]");
const API_BASE_URL = window.BEGINS_API_BASE || window.location.origin;
const apiUrl = (path) => new URL(path, API_BASE_URL).toString();
let projectCards = [];
let lightboxItems = [];
let lightboxIndex = 0;

const normalizeAssetPath = (path) => {
  if (!path) {
    return "";
  }

  if (/^(https?:|data:|\/\/)/.test(path)) {
    return path;
  }

  if (path.startsWith("/managed-photos/")) {
    return apiUrl(path);
  }

  return path.startsWith("/") ? "." + path : path;
};

const createImage = ({ image, alt }) => {
  const img = document.createElement("img");
  const original = normalizeAssetPath(image);
  img.loading = "lazy";
  img.decoding = "async";
  let optimized;
  if (original && !/^(https?:|data:|\/\/)/.test(original) && !/[?#]/.test(original)) {
    try { optimized = webpFiles[decodeURIComponent(new URL(original, location.href).pathname)]; } catch {}
  }
  if (optimized) img.addEventListener("error", () => { img.src = original; }, {once:true});
  showPhoto(img, image, optimized || original);
  img.alt = alt || "BEGIN.S DESIGN project image";
  return img;
};

const renderPhotos = (photos = []) => {
  photoFeed.innerHTML = "";

  photos.forEach((photo) => {
    const article = document.createElement("article");
    article.className = photo.blackAndWhite ? "photo-card is-bw" : "photo-card";
    article.dataset.title = photo.title || "BEGIN.S DESIGN";
    article.append(createImage(photo));
    photoFeed.append(article);
  });
};

const renderProjects = (projects = []) => {
  projectGrid.innerHTML = "";

  projects.forEach((project) => {
    const article = document.createElement("article");
    article.className = project.featured ? "work-card featured" : "work-card";
    article.append(createImage(project));

    if (project.gallery?.length) {
      const gallery = document.createElement("div");
      gallery.className = "project-gallery";
      gallery.hidden = true;
      project.gallery.forEach((item) => gallery.append(createImage(item)));
      article.append(gallery);
    }

    const info = document.createElement("div");
    info.className = "work-info";
    const title = document.createElement("h3");
    title.textContent = project.title || "PROJECT";
    info.append(title);
    article.append(info);
    projectGrid.append(article);
  });

  projectCards = Array.from(projectGrid.querySelectorAll(".work-card"));
};

const syncHeader = () => {
  header.classList.toggle("scrolled", window.scrollY > 24);
};

const closeLightbox = () => {
  lightbox.hidden = true;
  lightboxImage.src = "";
  lightboxImage.alt = "";
  lightboxCaption.textContent = "";
  document.body.style.overflow = "";
};

const getImageTitle = (image) => {
  const card = image.closest(".work-card, .photo-card");
  return card.querySelector("h3")?.textContent || card.dataset.title || image.alt;
};

const getImageSource = (image) => image.currentSrc || image.src;

const uniqueImagesBySource = (images) => {
  const seen = new Set();
  return images.filter((image) => {
    const source = getImageSource(image);
    if (seen.has(source)) {
      return false;
    }

    seen.add(source);
    return true;
  });
};

const showLightboxItem = (index) => {
  if (!lightboxItems.length) {
    return;
  }

  lightboxIndex = (index + lightboxItems.length) % lightboxItems.length;
  const image = lightboxItems[lightboxIndex];
  lightboxImage.src = getImageSource(image);
  lightboxImage.alt = image.alt;
  lightboxCaption.textContent = getImageTitle(image);
};

const openLightbox = (image) => {
  const card = image.closest(".work-card, .photo-card");

  if (card.classList.contains("work-card")) {
    const cardGallery = card.querySelector(".project-gallery");
    const cardMainImage = card.querySelector(":scope > img");
    lightboxItems = uniqueImagesBySource([cardMainImage, ...Array.from(cardGallery?.querySelectorAll("img") || [])]);
    lightboxIndex = 0;
    showLightboxItem(lightboxIndex);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    return;
  }

  const scope = image.closest(".photo-feed, .works-grid");
  lightboxItems = Array.from(scope.querySelectorAll("img")).filter((item) => !item.closest(".is-hidden"));
  lightboxIndex = lightboxItems.indexOf(image);
  showLightboxItem(lightboxIndex);
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
};

const bindGalleryClicks = () => {
  document.querySelectorAll(".work-card > img, .photo-card > img").forEach((image) => {
    image.addEventListener("click", () => {
      openLightbox(image);
    });
  });
};

const loadSiteContent = async () => {
  try {
    const [live] = await Promise.all([fetch(apiUrl("/api/photo-content"), { cache: "no-store",signal:AbortSignal.timeout?.(6000) }).catch(()=>null), loadPhotoAssets()]);
    const current = live?.ok ? (await live.json().catch(()=>null))?.content : null;
    if (current) {
      renderPhotos(current.photos);
      renderProjects(current.projects);
      bindGalleryClicks();
      return;
    }
    const response = await fetch("./data/site-content.json", { cache: "no-store" });

    if (!response.ok) {
      throw new Error("Content file could not be loaded");
    }

    const content = await response.json();
    renderPhotos(content.photos);
    renderProjects(content.projects);
    bindGalleryClicks();
  } catch (error) {
    console.error(error);
    photoFeed.innerHTML = '<p class="content-error">콘텐츠를 불러오지 못했습니다.</p>';
    projectGrid.innerHTML = '<p class="content-error">프로젝트를 불러오지 못했습니다.</p>';
  }
};

window.addEventListener("scroll", syncHeader, { passive: true });
syncHeader();

menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  mobileMenu.hidden = isOpen;
});

mobileMenu.addEventListener("click", (event) => {
  if (event.target.matches("a")) {
    menuButton.setAttribute("aria-expanded", "false");
    mobileMenu.hidden = true;
  }
});

lightboxClose.addEventListener("click", closeLightbox);
lightboxPrev.addEventListener("click", () => showLightboxItem(lightboxIndex - 1));
lightboxNext.addEventListener("click", () => showLightboxItem(lightboxIndex + 1));

lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) {
    closeLightbox();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !lightbox.hidden) {
    closeLightbox();
  }

  if (event.key === "ArrowLeft" && !lightbox.hidden) {
    showLightboxItem(lightboxIndex - 1);
  }

  if (event.key === "ArrowRight" && !lightbox.hidden) {
    showLightboxItem(lightboxIndex + 1);
  }
});

const spaceSelect = contactForm.elements.namedItem("space");
const customSpaceLabel = contactForm.querySelector("[data-custom-space]");
const customSpace = customSpaceLabel.querySelector("input");

function syncCustomSpace() {
  const selected = spaceSelect.value === "기타(직접입력)";
  customSpaceLabel.hidden = !selected;
  customSpace.disabled = !selected;
  customSpace.required = selected;
  customSpace.setCustomValidity("");
}

spaceSelect.addEventListener("change", syncCustomSpace);
customSpace.addEventListener("input", () => customSpace.setCustomValidity(""));
syncCustomSpace();

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = contactForm.querySelector('button[type="submit"]');
  const status = contactForm.querySelector('[role="status"]');
  if (button.disabled) return;

  const data = new FormData(contactForm);
  if (!customSpace.disabled) {
    const value = customSpace.value.trim();
    if (!value) {
      customSpace.setCustomValidity("공간 유형을 입력해주세요.");
      customSpace.reportValidity();
      return;
    }
    data.set("space", value);
  }

  button.disabled = true;
  button.textContent = "문의 보내는 중…";
  status.hidden = true;

  try {
    const response = await fetch(apiUrl("/api/contact"), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(data),
    });
    if (!response.ok) throw new Error(`Contact submission failed: ${response.status}`);
    const result = await response.json();
    contactForm.reset();
    syncCustomSpace();
    status.textContent = result.emailSent === false
      ? "문의는 접수됐지만 이메일 알림 발송에 실패했습니다. 관리자 페이지에서도 확인해주세요."
      : "문의가 접수되었습니다.";
  } catch {
    status.textContent = "문의를 보내지 못했습니다. 잠시 후 다시 시도해 주세요.";
  } finally {
    status.hidden = false;
    button.textContent = "문의하기";
    button.disabled = false;
  }
});

loadSiteContent();

