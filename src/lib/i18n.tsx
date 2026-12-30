"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Lang = "en" | "ar";

const translations = {
  en: {
    orgShort: "SSUP",
    orgFull: "Sudanese Students Union in Pakistan and its Associations",
    eventTitle: "Sudan Independence Day Celebration & General Assembly 2027",
    heroSubtitle: "One Nation. One Community. One Gathering.",
    heroDesc:
      "Join Sudanese students from universities across Pakistan as we come together to celebrate our national independence, strengthen our student community, and participate in the General Assembly of the Sudanese Students Union in Pakistan.",
    ctaReserve: "Reserve Your Seat",
    ctaExplore: "Explore the Event",
    navHome: "Home",
    navAbout: "About",
    navVenue: "Venue",
    navSeats: "Seat Map",
    navRegister: "Register",
    navAdmin: "Admin",
    navCheckin: "Check-in",
    labelDate: "Date",
    labelTime: "Start Time",
    labelVenue: "Venue",
    labelLocation: "Location",
    labelOrganizer: "Organizer",
    labelCapacity: "Capacity",
    labelDeadline: "Registration Deadline",
    tba: "To be announced",
    officialDate: "08 January 2027",
    officialVenue: "Chaudhary Fazal Muhammad Auditorium",
    officialLocation: "Superior University, Lahore, Pakistan",
    officialCapacity: "~200 Attendees",
    aboutHeading: "About the Gathering",
    aboutP1:
      "The Sudan Independence Day Celebration & General Assembly 2027 is an opportunity for Sudanese students across Pakistan to come together, celebrate their national identity, strengthen connections within their community, and contribute to a more united and organized student network.",
    aboutP2:
      "Organized by the Sudanese Students Union in Pakistan (SSUP), this gathering brings together Sudanese students from different universities for an occasion of national pride, cultural appreciation, community engagement, and collective participation.",
    objectivesTitle: "Key Objectives",
    obj1: "Celebrating Sudanese Independence Day",
    obj2: "Bringing Sudanese students together",
    obj3: "Strengthening student unity and solidarity",
    obj4: "Promoting Sudanese cultural identity",
    obj5: "Building connections across universities",
    obj6: "Supporting student representation and collective engagement",
    venueHeading: "Event Venue",
    venueSub: "Chaudhary Fazal Muhammad Auditorium — Superior University, Lahore",
    venueExteriorCaption: "Auditorium Exterior Entrance",
    venueInteriorCaption: "Auditorium Interior Hall & Main Stage",
    seatMapHeading: "Interactive Auditorium Seat Map",
    seatMapSub:
      "Select an available green seat to begin your official reservation. Availability is verified live against the database.",
    stageLabel: "MAIN STAGE",
    ledScreenLabel: "LED PRESENTATION SCREEN",
    podiumLabel: "SPEAKER PODIUM",
    centralAisle: "CENTRAL AISLE",
    rearEntrance: "REAR ENTRANCE & CHECK-IN",
    leftSection: "Left Section",
    rightSection: "Right Section",
    legendAvailable: "Available",
    legendReserved: "Reserved",
    legendSelected: "Selected",
    legendBlocked: "Blocked / Unavailable",
    statTotal: "Total Capacity",
    statAvailable: "Available",
    statReserved: "Reserved",
    statBlocked: "Blocked",
    selectedSeatLabel: "Selected Seat",
    sectionLabel: "Section",
    rowLabel: "Row",
    proceedToRegister: "Confirm & Proceed to Registration",
    clearSelection: "Clear Selection",
    regHeading: "Attendee Registration",
    regSub: "Complete your details to confirm your seat reservation.",
    fieldFullName: "Full Name",
    fieldPhone: "Phone Number",
    fieldUniversity: "University / Institution",
    fieldEmail: "Email Address (Optional)",
    fieldNationality: "Nationality (Optional)",
    confirmCheckbox:
      "I confirm that I will attend the Sudan Independence Day Celebration & General Assembly 2027.",
    reviewBooking: "Review Booking Summary",
    submitBooking: "Confirm Reservation",
    backToEdit: "Edit Details",
    backToMap: "Change Seat",
    summaryHeading: "Confirm Your Reservation",
    ticketConfirmed: "CONFIRMED",
    ticketCheckedIn: "CHECKED IN",
    ticketCancelled: "CANCELLED",
    downloadQr: "Download QR Code",
    downloadPdf: "Download Digital Ticket (PDF)",
    viewDetails: "View Booking Details",
    bookingRef: "Booking Reference",
    assignedSeat: "Assigned Seat",
    seatGuidanceTitle: "How to Find Your Seat",
    announcementsLabel: "Official Announcements",
    contactHeading: "Contact & Official Inquiries",
    footerRights: "Sudanese Students Union in Pakistan and its Associations (SSUP). All rights reserved.",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    resetView: "Reset",
    refreshSeats: "Refresh Live Status",
    seatTakenError:
      "This seat was just reserved by another attendee. Please select another available seat.",
    registrationClosed: "Registration is currently closed.",
    loading: "Loading...",
    saveSuccess: "Changes saved successfully.",
    dbNotConfiguredTitle: "Database Setup Pending",
    dbNotConfiguredBody:
      "Connect your Supabase credentials in .env.local to activate live reservations, tickets, and admin controls.",
  },
  ar: {
    orgShort: "SSUP",
    orgFull: "اتحاد الطلاب السودانيين في باكستان وروابطه",
    eventTitle: "احتفالية عيد استقلال السودان والجمعية العمومية 2027",
    heroSubtitle: "وطن واحد. مجتمع واحد. لقاء واحد.",
    heroDesc:
      "انضم إلى الطلاب السودانيين من مختلف الجامعات في باكستان للاحتفاء بعيد استقلالنا الوطني، وتعزيز وحدة مجتمعنا الطلابي، والمشاركة في الجمعية العمومية لاتحاد الطلاب السودانيين في باكستان.",
    ctaReserve: "احجز مقعدك",
    ctaExplore: "استكشف الفعالية",
    navHome: "الرئيسية",
    navAbout: "عن الفعالية",
    navVenue: "القاعة",
    navSeats: "خريطة المقاعد",
    navRegister: "التسجيل",
    navAdmin: "لوحة الإدارة",
    navCheckin: "التحقق والدخول",
    labelDate: "التاريخ",
    labelTime: "وقت البدء",
    labelVenue: "القاعة",
    labelLocation: "الموقع",
    labelOrganizer: "الجهة المنظمة",
    labelCapacity: "السعة الاستيعابية",
    labelDeadline: "آخر موعد للتسجيل",
    tba: "يُعلن لاحقاً",
    officialDate: "08 يناير 2027",
    officialVenue: "مدرج تشودري فضل محمد",
    officialLocation: "جامعة سوبيريور، لاهور، باكستان",
    officialCapacity: "حوالي 200 مشارك",
    aboutHeading: "عن هذا اللقاء الوطني",
    aboutP1:
      "تُعد احتفالية عيد استقلال السودان والجمعية العمومية 2027 فرصة للطلاب السودانيين في مختلف الجامعات الباكستانية للالتقاء والاحتفاء بهويتهم الوطنية، وتعزيز الروابط داخل مجتمعهم، والإسهام في بناء شبكة طلابية أكثر وحدة وتنظيماً.",
    aboutP2:
      "ينظم اتحاد الطلاب السودانيين في باكستان هذا التجمع ليضم الطلاب السودانيين من مختلف الجامعات في مناسبة للفخر الوطني والتقدير الثقافي والتفاعل المجتمعي والمشاركة الجماعية.",
    objectivesTitle: "الأهداف الرئيسية",
    obj1: "الاحتفاء بعيد استقلال السودان",
    obj2: "جمع الطلاب السودانيين معاً",
    obj3: "تعزيز الوحدة والتضامن الطلابي",
    obj4: "التعريف بالهوية الثقافية السودانية",
    obj5: "بناء روابط تواصل بين الجامعات",
    obj6: "دعم التمثيل الطلابي والمشاركة الجماعية",
    venueHeading: "مكان إقامة الفعالية",
    venueSub: "مدرج تشودري فضل محمد — جامعة سوبيريور، لاهور",
    venueExteriorCaption: "المدخل الخارجي للمدرج",
    venueInteriorCaption: "القاعة الداخلية والمسرح الرئيسي",
    seatMapHeading: "خريطة المقاعد التفاعلية للمدرج",
    seatMapSub:
      "اختر مقعداً متاحاً باللون الأخضر لبدء الحجز الرسمي. يتم التحقق من التوفر مباشرةً من قاعدة البيانات.",
    stageLabel: "المسرح الرئيسي",
    ledScreenLabel: "شاشة العرض LED",
    podiumLabel: "منصة المتحدثين",
    centralAisle: "الممر الأوسط",
    rearEntrance: "المدخل الخلفي والتسجيل",
    leftSection: "القسم الأيسر",
    rightSection: "القسم الأيمن",
    legendAvailable: "متاح",
    legendReserved: "محجوز",
    legendSelected: "مختار",
    legendBlocked: "مغلق / غير متاح",
    statTotal: "إجمالي المقاعد",
    statAvailable: "متاح",
    statReserved: "محجوز",
    statBlocked: "مغلق",
    selectedSeatLabel: "المقعد المختار",
    sectionLabel: "القسم",
    rowLabel: "الصف",
    proceedToRegister: "تأكيد المقعد ومتابعة التسجيل",
    clearSelection: "إلغاء الاختيار",
    regHeading: "تسجيل الحضور",
    regSub: "أكمل بياناتك لتأكيد حجز مقعدك الرسمي.",
    fieldFullName: "الاسم الكامل",
    fieldPhone: "رقم الهاتف",
    fieldUniversity: "الجامعة / المؤسسة التعليمية",
    fieldEmail: "البريد الإلكتروني (اختياري)",
    fieldNationality: "الجنسية (اختياري)",
    confirmCheckbox:
      "أؤكد حضوري لاحتفالية عيد استقلال السودان والجمعية العمومية 2027.",
    reviewBooking: "مراجعة ملخص الحجز",
    submitBooking: "تأكيد الحجز",
    backToEdit: "تعديل البيانات",
    backToMap: "تغيير المقعد",
    summaryHeading: "تأكيد بيانات الحجز",
    ticketConfirmed: "مؤكد",
    ticketCheckedIn: "تم تسجيل الدخول",
    ticketCancelled: "ملغى",
    downloadQr: "تحميل رمز QR",
    downloadPdf: "تحميل التذكرة الرقمية (PDF)",
    viewDetails: "عرض تفاصيل الحجز",
    bookingRef: "الرقم المرجعي للحجز",
    assignedSeat: "المقعد المخصص",
    seatGuidanceTitle: "طريقة الوصول إلى مقعدك",
    announcementsLabel: "الإعلانات الرسمية",
    contactHeading: "التواصل والاستفسارات الرسمية",
    footerRights: "اتحاد الطلاب السودانيين في باكستان وروابطه (SSUP). جميع الحقوق محفوظة.",
    zoomIn: "تكبير",
    zoomOut: "تصغير",
    resetView: "إعادة ضبط",
    refreshSeats: "تحديث الحالة المباشرة",
    seatTakenError:
      "تم حجز هذا المقعد للتو من قبل مشارك آخر. يرجى اختيار مقعد متاح آخر.",
    registrationClosed: "التسجيل مغلق حالياً.",
    loading: "جارٍ التحميل...",
    saveSuccess: "تم حفظ التغييرات بنجاح.",
    dbNotConfiguredTitle: "إعداد قاعدة البيانات معلق",
    dbNotConfiguredBody:
      "يرجى إضافة بيانات اتصال Supabase في ملف .env.local لتفعيل الحجوزات المباشرة والتذاكر ولوحة الإدارة.",
  },
} as const;

type Dictionary = { [K in keyof typeof translations.en]: string };

interface I18nContextValue {
  lang: Lang;
  dir: "ltr" | "rtl";
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: Dictionary;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "en",
  dir: "ltr",
  setLang: () => {},
  toggleLang: () => {},
  t: translations.en,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ssup-lang");
      if (saved === "ar" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  useEffect(() => {
    const dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang]);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem("ssup-lang", next);
    } catch {
      // Ignore storage failures
    }
  };

  const toggleLang = () => setLang(lang === "en" ? "ar" : "en");

  return (
    <I18nContext.Provider
      value={{
        lang,
        dir: lang === "ar" ? "rtl" : "ltr",
        setLang,
        toggleLang,
        t: translations[lang],
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
