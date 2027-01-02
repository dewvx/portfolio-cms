export type Locale = 'th' | 'en';

export const DEFAULT_LOCALE: Locale = 'th';
export const LOCALE_COOKIE_NAME = 'portfolio_locale';

export function normalizeLocale(raw: string | null | undefined): Locale {
  return raw?.trim().toLowerCase() === 'en' ? 'en' : 'th';
}

export type PublicUiCopy = {
  nav: {
    showcase: string;
    about: string;
    focusAreas: string;
    works: string;
    contact: string;
    openMenu: string;
    closeMenu: string;
    switchLanguage: string;
  };
  lamp: {
    turnOnLabel: string;
    turnOffLabel: string;
    hintOff: string;
    hintOn: string;
  };
  showcase: {
    badge: string;
    headingPrefix: string;
    headingAccent: string;
    subtitle: string;
    modes: {
      sphere: string;
      dome: string;
      helix: string;
      tunnel: string;
    };
    dragHint: string;
    playLabel: string;
    pauseLabel: string;
    resetView: string;
    openLink: string;
    closeModal: string;
    prevSlide: string;
    nextSlide: string;
    itemsUnit: string;
  };
  hero: {
    specialtiesAria: string;
    resumeButton: string;
  };
  about: {
    badge: string;
    experienceTitle: string;
    skillsTitle: string;
    resumeButton: string;
  };
  focusAreas: {
    subtitle: string;
    empty: string;
  };
  works: {
    subtitle: string;
    allFolderLabel: string;
    allShort: string;
    countUnit: string;
    categoriesAria: string;
    searchAria: string;
    searchPlaceholder: string;
    clearSearchAria: string;
    clearAllFilters: string;
    showAllWorks: string;
    emptyFilteredTitle: string;
    emptyFilteredBody: string;
    emptyAllTitle: string;
    emptyAllBody: string;
    noPreview: string;
    enterRoomButton: string;
    folderClickHint: string;
    folderExpandAria: string;
    folderCollapseAria: string;
    folderOpenRoom: string;
    itemsUnit: string;
    roomLabel: string;
    roomExitButton: string;
    roomCloseAria: string;
    roomPrevAria: string;
    roomNextAria: string;
    roomOpenCaseStudy: string;
    roomSwitchAria: string;
    roomKeyboardHint: string;
    roomShotsLabel: string;
    roomEmptyTitle: string;
    roomSwitchAll: string;
    cursorOpenCase: string;
    showreelPlay: string;
    showreelPause: string;
    viewRing: string;
    viewSpotlight: string;
    ringDragHint: string;
    ringExpandAction: string;
  };
  contact: {
    heading: string;
    subtitle: string;
    scanToContact: string;
    qrAltPrefix: string;
  };
  contactForm: {
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    contactLabel: string;
    contactPlaceholder: string;
    subjectLabel: string;
    subjectOptional: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitButton: string;
    submittingButton: string;
    successMessage: string;
    defaultError: string;
    networkError: string;
  };
  projectDetail: {
    draftBanner: string;
    editInAdmin: string;
    backToWorks: string;
    backToHome: string;
    yearLabel: string;
    roleLabel: string;
    clientLabel: string;
    videoHeading: string;
    videoOpenOriginal: string;
    galleryAria: string;
    galleryCountUnit: string;
    openLightboxPrefix: string;
    closeLightboxAria: string;
    prevImageAria: string;
    nextImageAria: string;
    prevNextAria: string;
    prevProject: string;
    nextProject: string;
    homeButton: string;
    galleryRingView: string;
    galleryGridView: string;
    galleryRingTitle: string;
    galleryDragHint: string;
    galleryShotFallback: string;
  };
};

export const PUBLIC_UI_COPY: Record<Locale, PublicUiCopy> = {
  th: {
    nav: {
      showcase: '3D แกลเลอรี',
      about: 'เกี่ยวกับ',
      focusAreas: 'ความเชี่ยวชาญ',
      works: 'ผลงาน',
      contact: 'ติดต่อ',
      openMenu: 'เปิดเมนูนำทาง',
      closeMenu: 'ปิดเมนูนำทาง',
      switchLanguage: 'สลับภาษา',
    },
    lamp: {
      turnOnLabel: 'เปิดไฟให้เว็บมีสีสัน',
      turnOffLabel: 'ปิดไฟเป็นโหมดสีเทา',
      hintOff: 'คลิกเปิดไฟ',
      hintOn: 'ปิดไฟ',
    },
    showcase: {
      badge: 'Interactive 3D Archive',
      headingPrefix: 'ORBIS',
      headingAccent: 'Showcase',
      subtitle:
        'ลากเพื่อหมุนสำรวจผลงานแบบ 3 มิติ สลับมุมมองได้ 4 รูปแบบ หรือคลิกที่ภาพเพื่อขยายดูรายละเอียดเต็ม',
      modes: {
        sphere: 'Sphere',
        dome: 'Dome',
        helix: 'Helix',
        tunnel: 'Tunnel',
      },
      dragHint: 'ลากเพื่อหมุน 3D · ใช้ปุ่ม ← → หรือคลิกภาพเพื่อเปิดดูเต็มจอ',
      playLabel: 'หมุนอัตโนมัติ',
      pauseLabel: 'หยุดหมุน',
      resetView: 'รีเซ็ตมุมมอง',
      openLink: 'เปิดดูผลงาน',
      closeModal: 'ปิดหน้าต่างภาพขยาย',
      prevSlide: 'ภาพก่อนหน้า',
      nextSlide: 'ภาพถัดไป',
      itemsUnit: 'ภาพ',
    },
    hero: {
      specialtiesAria: 'สาขาความเชี่ยวชาญ',
      resumeButton: 'Resume (PDF)',
    },
    about: {
      badge: 'เกี่ยวกับฉัน',
      experienceTitle: 'ประสบการณ์ & การศึกษา',
      skillsTitle: 'ทักษะ & เครื่องมือ',
      resumeButton: 'เปิดอ่าน Resume (PDF)',
    },
    focusAreas: {
      subtitle:
        'ขอบเขตงานและความเชี่ยวชาญหลักที่พร้อมช่วยเปลี่ยนไอเดียของคุณให้เป็นงานออกแบบที่ชัดเจนและใช้งานได้จริง',
      empty: 'ยังไม่มีรายการความเชี่ยวชาญที่แสดงผลในขณะนี้',
    },
    works: {
      subtitle: 'คลิกที่โฟลเดอร์เพื่อก้าวเข้าสู่ห้องจัดแสดงผลงานของหมวดนั้น หรือค้นหาตามเทคโนโลยีด้านล่าง',
      allFolderLabel: 'ทั้งหมด (All)',
      allShort: 'ทั้งหมด',
      countUnit: 'ผลงาน',
      categoriesAria: 'หมวดหมู่ผลงาน',
      searchAria: 'ค้นหาผลงานและเทคโนโลยี',
      searchPlaceholder: 'ค้นหาผลงาน, Tech Stack หรือคำสำคัญ เช่น Next.js, Figma...',
      clearSearchAria: 'ล้างคำค้นหา',
      clearAllFilters: 'ล้างตัวกรองทั้งหมด',
      showAllWorks: 'ดูผลงานทั้งหมด',
      emptyFilteredTitle: 'ยังไม่มีผลงานที่ตรงกับตัวกรอง',
      emptyFilteredBody: 'ลองเปลี่ยนคำค้นหา ลบแท็กที่เลือก หรือดูผลงานทั้งหมดที่เปิดเผยแพร่ไว้ได้เลยครับ',
      emptyAllTitle: 'ยังไม่มีผลงานที่เผยแพร่ในขณะนี้',
      emptyAllBody: 'กำลังเตรียมอัปเดตผลงานชุดใหม่เร็ว ๆ นี้ครับ',
      noPreview: 'No Preview',
      enterRoomButton: 'เข้าห้องจัดแสดง',
      folderClickHint: 'คลิกเข้าห้องผลงาน',
      folderExpandAria: 'กางดูภาพในโฟลเดอร์',
      folderCollapseAria: 'พับปิดโฟลเดอร์',
      folderOpenRoom: 'เข้าห้องงาน',
      itemsUnit: 'รายการ',
      roomLabel: 'ห้องจัดแสดงผลงาน',
      roomExitButton: 'ออกสู่หน้ารวม (ESC)',
      roomCloseAria: 'ปิดห้องจัดแสดงผลงาน',
      roomPrevAria: 'ดูผลงานชิ้นก่อนหน้าในห้อง',
      roomNextAria: 'ดูผลงานชิ้นถัดไปในห้อง',
      roomOpenCaseStudy: 'เปิดดูรายละเอียดเต็ม',
      roomSwitchAria: 'สลับห้องหมวดหมู่ผลงาน',
      roomKeyboardHint: 'ปัดซ้าย-ขวา หรือกดปุ่ม ← → เพื่อเดินชมผลงานในห้อง · กด ESC เพื่อออก',
      roomShotsLabel: 'ภาพในผลงาน',
      roomEmptyTitle: 'ห้องหมวดหมู่นี้ยังไม่มีผลงานที่เผยแพร่',
      roomSwitchAll: 'ย้ายไปห้องรวมผลงานทั้งหมด',
      cursorOpenCase: 'เปิดอ่านเคสเต็ม ✦',
      showreelPlay: 'เล่น Showreel',
      showreelPause: 'หยุด Showreel',
      viewRing: 'Gallery Ring',
      viewSpotlight: 'Spotlight',
      ringDragHint: 'ลากซ้าย-ขวา ชี้รายการด้านบน หรือคลิกการ์ดกลางเพื่อดูภาพใหญ่',
      ringExpandAction: 'คลิกเพื่อขยายดูเต็มจอ',
    },
    contact: {
      heading: 'พร้อมร่วมงานหรือพูดคุยไอเดียใหม่',
      subtitle:
        'หากสนใจร่วมงานด้าน Full-Stack Web Development, UI/UX หรือโปรเจกต์ออกแบบ สามารถส่งข้อความผ่านฟอร์ม ส่งอีเมล หรือติดตามช่องทางด้านล่างได้เลยครับ',
      scanToContact: 'สแกนเพื่อติดต่อ',
      qrAltPrefix: 'QR Code สำหรับติดต่อ',
    },
    contactForm: {
      title: 'ส่งข้อความถึงฉันโดยตรง',
      subtitle: 'ข้อความจะถูกแจ้งเตือนเข้า LINE ของเจ้าของเว็บไซต์โดยตรง',
      nameLabel: 'ชื่อผู้ติดต่อ',
      namePlaceholder: 'เช่น คุณสมชาย',
      contactLabel: 'ช่องทางติดต่อกลับ',
      contactPlaceholder: 'อีเมล / LINE ID / เบอร์โทร',
      subjectLabel: 'หัวข้อ',
      subjectOptional: '(ไม่บังคับ)',
      subjectPlaceholder: 'เช่น สอบถามเรื่องตำแหน่งงาน / โปรเจกต์',
      messageLabel: 'รายละเอียดข้อความ',
      messagePlaceholder: 'เล่าเกี่ยวกับงาน โปรเจกต์ หรือช่วงเวลาที่สะดวกให้ติดต่อกลับ...',
      submitButton: 'ส่งข้อความเลย',
      submittingButton: 'กำลังส่งข้อความ...',
      successMessage: 'ส่งข้อความเรียบร้อยแล้ว ขอบคุณที่ติดต่อเข้ามาครับ',
      defaultError: 'ส่งข้อความไม่สำเร็จ กรุณาลองใหม่อีกครั้งหรือติดต่อผ่านอีเมล',
      networkError: 'เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง',
    },
    projectDetail: {
      draftBanner: 'โหมดดูตัวอย่างแบบร่าง (Draft Preview) — ผลงานนี้ยังไม่เผยแพร่ต่อสาธารณะ',
      editInAdmin: 'กลับไปแก้ไขใน Admin',
      backToWorks: 'กลับไปยังผลงานทั้งหมด',
      backToHome: 'กลับสู่หน้าแรก',
      yearLabel: 'ปี',
      roleLabel: 'บทบาท',
      clientLabel: 'ลูกค้า / องค์กร',
      videoHeading: 'วิดีโอแนะนำผลงาน',
      videoOpenOriginal: 'เปิดดูต้นฉบับ',
      galleryAria: 'แกลเลอรีรูปภาพผลงาน',
      galleryCountUnit: 'ภาพ',
      openLightboxPrefix: 'เปิดดูภาพขยาย',
      closeLightboxAria: 'ปิดภาพขยาย',
      prevImageAria: 'ภาพก่อนหน้า',
      nextImageAria: 'ภาพถัดไป',
      prevNextAria: 'ผลงานก่อนหน้าและถัดไป',
      prevProject: 'ผลงานก่อนหน้า',
      nextProject: 'ผลงานถัดไป',
      homeButton: 'หน้าแรก',
      galleryRingView: 'Gallery Ring',
      galleryGridView: 'Grid',
      galleryRingTitle: 'GALLERY RING',
      galleryDragHint: 'ชี้ชื่อภาพด้านบน ลากวงแหวน หรือคลิกภาพตรงกลางเพื่อขยาย',
      galleryShotFallback: 'ภาพที่',
    },
  },
  en: {
    nav: {
      showcase: '3D Gallery',
      about: 'About',
      focusAreas: 'Focus Areas',
      works: 'Works',
      contact: 'Contact',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      switchLanguage: 'Switch language',
    },
    lamp: {
      turnOnLabel: 'Turn on the light for full color',
      turnOffLabel: 'Turn off the light for monochrome',
      hintOff: 'Click to light up',
      hintOn: 'Lights off',
    },
    showcase: {
      badge: 'Interactive 3D Archive',
      headingPrefix: 'ORBIS',
      headingAccent: 'Showcase',
      subtitle:
        'Drag to orbit the collection in 3D, switch between four spatial layouts, or click any frame to inspect it fullscreen.',
      modes: {
        sphere: 'Sphere',
        dome: 'Dome',
        helix: 'Helix',
        tunnel: 'Tunnel',
      },
      dragHint: 'Drag to orbit · Use ← → keys or click any card to expand',
      playLabel: 'Auto-Rotate',
      pauseLabel: 'Pause',
      resetView: 'Reset View',
      openLink: 'Open Project',
      closeModal: 'Close preview',
      prevSlide: 'Previous slide',
      nextSlide: 'Next slide',
      itemsUnit: 'items',
    },
    hero: {
      specialtiesAria: 'Areas of focus',
      resumeButton: 'Resume (PDF)',
    },
    about: {
      badge: 'About Me',
      experienceTitle: 'Experience & Education',
      skillsTitle: 'Skills & Tools',
      resumeButton: 'View Resume (PDF)',
    },
    focusAreas: {
      subtitle:
        'Core disciplines and capabilities focused on turning ideas into clear, practical, and polished digital products.',
      empty: 'No focus areas are currently visible.',
    },
    works: {
      subtitle: 'Click any glass folder to step inside its Exhibition Room, or filter the archive below.',
      allFolderLabel: 'All Projects',
      allShort: 'All',
      countUnit: 'works',
      categoriesAria: 'Project categories',
      searchAria: 'Search projects and technologies',
      searchPlaceholder: 'Search title, tech stack, or keyword (e.g. Next.js, Figma)...',
      clearSearchAria: 'Clear search',
      clearAllFilters: 'Clear all filters',
      showAllWorks: 'View all works',
      emptyFilteredTitle: 'No works match your current filters',
      emptyFilteredBody: 'Try adjusting your search query, removing a tag filter, or viewing all published projects.',
      emptyAllTitle: 'No published works yet',
      emptyAllBody: 'New portfolio projects are on the way soon.',
      noPreview: 'No Preview',
      enterRoomButton: 'Exhibition Room',
      folderClickHint: 'Click to enter room',
      folderExpandAria: 'Expand folder previews',
      folderCollapseAria: 'Collapse folder previews',
      folderOpenRoom: 'Open Room',
      itemsUnit: 'items',
      roomLabel: 'Exhibition Room',
      roomExitButton: 'Back to Archive (ESC)',
      roomCloseAria: 'Close exhibition room',
      roomPrevAria: 'Previous artwork in room',
      roomNextAria: 'Next artwork in room',
      roomOpenCaseStudy: 'Open Full Case Study',
      roomSwitchAria: 'Switch category exhibition room',
      roomKeyboardHint: 'Swipe or press ← → keys to walk the gallery · Press ESC to exit',
      roomShotsLabel: 'Shots',
      roomEmptyTitle: 'No published works inside this category room yet',
      roomSwitchAll: 'Enter All Works Room',
      cursorOpenCase: 'Open Case Study ✦',
      showreelPlay: 'Play Showreel',
      showreelPause: 'Pause Showreel',
      viewRing: 'Gallery Ring',
      viewSpotlight: 'Spotlight',
      ringDragHint: 'Drag the arc, hover the index, or click the center piece to expand',
      ringExpandAction: 'Click to expand',
    },
    contact: {
      heading: "Let's work together or talk ideas",
      subtitle:
        'Interested in Full-Stack Web Development, UI/UX, or design collaboration? Send a message via the form, email me directly, or connect through the links below.',
      scanToContact: 'Scan to connect',
      qrAltPrefix: 'QR code to contact',
    },
    contactForm: {
      title: 'Send me a message',
      subtitle: 'Messages are forwarded straight to my LINE OA for a fast reply.',
      nameLabel: 'Your name',
      namePlaceholder: 'e.g. Alex Johnson',
      contactLabel: 'How to reach you',
      contactPlaceholder: 'Email / LINE ID / Phone',
      subjectLabel: 'Subject',
      subjectOptional: '(optional)',
      subjectPlaceholder: 'e.g. Job opportunity / Project inquiry',
      messageLabel: 'Message',
      messagePlaceholder: 'Tell me about the role, project scope, or preferred time to chat...',
      submitButton: 'Send message',
      submittingButton: 'Sending...',
      successMessage: 'Message sent! Thanks for reaching out.',
      defaultError: 'Could not send your message. Please try again or email directly.',
      networkError: 'Network error occurred. Please try again.',
    },
    projectDetail: {
      draftBanner: 'Draft Preview — this project is not yet published to the public.',
      editInAdmin: 'Edit in Admin',
      backToWorks: 'Back to all works',
      backToHome: 'Back to home',
      yearLabel: 'Year',
      roleLabel: 'Role',
      clientLabel: 'Client / Organization',
      videoHeading: 'Project Video',
      videoOpenOriginal: 'Open original',
      galleryAria: 'Project image gallery',
      galleryCountUnit: 'images',
      openLightboxPrefix: 'View full-size image',
      closeLightboxAria: 'Close lightbox',
      prevImageAria: 'Previous image',
      nextImageAria: 'Next image',
      prevNextAria: 'Previous and next projects',
      prevProject: 'Previous project',
      nextProject: 'Next project',
      homeButton: 'Home',
      galleryRingView: 'Gallery Ring',
      galleryGridView: 'Grid',
      galleryRingTitle: 'GALLERY RING',
      galleryDragHint: 'Hover index, drag the ring, or click center image to expand',
      galleryShotFallback: 'Artwork',
    },
  },
};

export function getPublicUiCopy(locale: Locale = DEFAULT_LOCALE): PublicUiCopy {
  return PUBLIC_UI_COPY[locale] ?? PUBLIC_UI_COPY.th;
}
