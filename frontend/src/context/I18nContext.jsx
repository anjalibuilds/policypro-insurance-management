import { createContext, useContext, useState, useCallback, useMemo } from 'react'

const translations = {
  en: {
    dashboard: 'Dashboard', customers: 'Customers', policies: 'Policies', claims: 'Claims',
    premiums: 'Premiums', documents: 'Documents', reports: 'Reports', employees: 'Employees',
    logout: 'Log out', login: 'Log in', register: 'Create account', email: 'Email', password: 'Password',
    welcome_back: 'Welcome back', sign_in_sub: 'Sign in to manage policies, claims and premiums.',
    active_policies: 'Active Policies', total_customers: 'Total Customers', premium_collected: 'Premium Collected',
    pending_claims: 'Pending Claims', new_customer: 'New Customer', new_policy: 'New Policy',
    submit_claim: 'Submit Claim', search: 'Search', status: 'Status', policy_number: 'Policy Number',
    policy_type: 'Type', premium_amount: 'Premium', start_date: 'Start Date', end_date: 'End Date',
    save: 'Save', cancel: 'Cancel', close: 'Close', name: 'Name', phone: 'Phone', address: 'Address',
    all_rights: 'A demo enterprise insurance platform.', renew: 'Renew', cancel_policy: 'Cancel Policy',
    view_certificate: 'Certificate', view_qr: 'QR Code', claim_amount: 'Claim Amount', reason: 'Reason',
    approve: 'Approve', reject: 'Reject', verify: 'Verify', pay_now: 'Pay Now', due_date: 'Due Date',
    send_reminder: 'Send Reminder', upload: 'Upload', download: 'Download', export_pdf: 'Export PDF',
    export_excel: 'Export Excel', audit_log: 'Audit Log', role: 'Role', dark_mode: 'Dark mode',
    light_mode: 'Light mode', no_results: 'Nothing here yet.', loading: 'Loading…',
  },
  hi: {
    dashboard: 'डैशबोर्ड', customers: 'ग्राहक', policies: 'पॉलिसी', claims: 'दावे',
    premiums: 'प्रीमियम', documents: 'दस्तावेज़', reports: 'रिपोर्ट', employees: 'कर्मचारी',
    logout: 'लॉग आउट', login: 'लॉग इन', register: 'खाता बनाएं', email: 'ईमेल', password: 'पासवर्ड',
    welcome_back: 'वापसी पर स्वागत है', sign_in_sub: 'पॉलिसी, दावे और प्रीमियम प्रबंधित करने के लिए साइन इन करें।',
    active_policies: 'सक्रिय पॉलिसी', total_customers: 'कुल ग्राहक', premium_collected: 'प्रीमियम एकत्रित',
    pending_claims: 'लंबित दावे', new_customer: 'नया ग्राहक', new_policy: 'नई पॉलिसी',
    submit_claim: 'दावा प्रस्तुत करें', search: 'खोजें', status: 'स्थिति', policy_number: 'पॉलिसी संख्या',
    policy_type: 'प्रकार', premium_amount: 'प्रीमियम', start_date: 'शुरुआत तिथि', end_date: 'समाप्ति तिथि',
    save: 'सहेजें', cancel: 'रद्द करें', close: 'बंद करें', name: 'नाम', phone: 'फ़ोन', address: 'पता',
    all_rights: 'एक डेमो एंटरप्राइज़ बीमा मंच।', renew: 'नवीनीकृत करें', cancel_policy: 'पॉलिसी रद्द करें',
    view_certificate: 'प्रमाणपत्र', view_qr: 'क्यूआर कोड', claim_amount: 'दावा राशि', reason: 'कारण',
    approve: 'स्वीकृत करें', reject: 'अस्वीकार करें', verify: 'सत्यापित करें', pay_now: 'अभी भुगतान करें', due_date: 'नियत तारीख',
    send_reminder: 'अनुस्मारक भेजें', upload: 'अपलोड करें', download: 'डाउनलोड करें', export_pdf: 'पीडीएफ निर्यात करें',
    export_excel: 'एक्सेल निर्यात करें', audit_log: 'ऑडिट लॉग', role: 'भूमिका', dark_mode: 'डार्क मोड',
    light_mode: 'लाइट मोड', no_results: 'यहाँ अभी कुछ नहीं है।', loading: 'लोड हो रहा है…',
  },
}

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem('imp_lang') || 'en')

  const changeLang = useCallback((l) => {
    setLang(l)
    localStorage.setItem('imp_lang', l)
  }, [])

  const t = useCallback((key) => translations[lang]?.[key] ?? translations.en[key] ?? key, [lang])

  const value = useMemo(() => ({ lang, changeLang, t }), [lang, changeLang, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export const useI18n = () => useContext(I18nContext)
