// What the government and the Panchanga Nirnayak Samiti published for a
// Bikram Sambat year: which days are holidays, for whom, and when the major
// festivals fall. These are decisions someone made, so they are data. The
// rule-based festivals in festivals.js serve the other years and give way to
// these wherever both name the same festival.
//
// A `date` is [month, day] in Bikram Sambat; an entry with `to` covers the
// days up to it. `holiday` is 'nationwide' or 'scoped' for a day the
// government declared off, and absent otherwise; `scope` says for whom.

export const RELIGIOUS = 'religious';
export const CULTURAL = 'cultural';
export const NATIONAL = 'national';

export const OFFICIAL_YEARS = {
    2083: {
        // गृह मन्त्रालय (सूचना नं. ६७/११/१८), नेपाल राजपत्रमा प्रकाशित:
        // https://moha.gov.np/page/government-and-public-holidays-in-2083
        // बडादशैँ र तिहारका साइत: नेपाल पञ्चाङ्ग निर्णायक समिति, २०८३/०६/२० र २०८३/०९/१०:
        // https://npns.gov.np/content/20/dashain-2083-subhasaait/
        // https://npns.gov.np/content/21/announcement-regarding-the-date-of-tihar-2083
        // इद, भोटोजात्रा, सारुवा पावनी र गुरु नानक जयन्तीका मिति सरकारले पछि तोक्ने
        // भनेकोले यहाँ छैनन्।
        gazette: 'गृह मन्त्रालय, २०८२/११/१८',
        url: 'https://moha.gov.np/page/government-and-public-holidays-in-2083',
        entries: [
            {date: [1, 1], name: 'नववर्ष', kind: NATIONAL, holiday: 'nationwide', key: 'new-year'},
            {date: [1, 18], name: 'श्रमिक दिवस', kind: NATIONAL, holiday: 'nationwide', key: 'labour-day'},
            {date: [1, 18], name: 'चण्डीपूर्णिमा', kind: RELIGIOUS, holiday: 'nationwide'},
            {date: [1, 18], name: 'बुद्धजयन्ती', kind: RELIGIOUS, holiday: 'nationwide', key: 'buddha-jayanti'},
            {date: [1, 18], name: 'उभौली', kind: CULTURAL, holiday: 'nationwide', key: 'ubhauli'},
            {date: [2, 15], name: 'गणतन्त्र दिवस', kind: NATIONAL, holiday: 'nationwide', key: 'republic-day'},
            {date: [5, 12], name: 'जनैपूर्णिमा · रक्ष्याबन्धन', kind: RELIGIOUS, holiday: 'nationwide', key: 'janai-purnima'},
            {date: [5, 13], name: 'गाईजात्रा', kind: CULTURAL, holiday: 'scoped', scope: 'काठमाडौं उपत्यका र नेवार समुदाय', key: 'gai-jatra'},
            {date: [5, 19], name: 'श्रीकृष्णजन्माष्टमी', kind: RELIGIOUS, holiday: 'nationwide', key: 'janmashtami'},
            {date: [5, 19], name: 'गौरा पर्व', kind: RELIGIOUS, holiday: 'nationwide', key: 'gaura'},
            {date: [5, 29], name: 'हरितालिका तीज', kind: RELIGIOUS, holiday: 'scoped', scope: 'महिला', key: 'teej'},
            {date: [6, 3], name: 'संविधान दिवस', kind: NATIONAL, holiday: 'nationwide', key: 'constitution-day'},
            {date: [6, 9], name: 'इन्द्रजात्रा', kind: CULTURAL, holiday: 'scoped', scope: 'काठमाडौं उपत्यका', key: 'indra-jatra'},
            {date: [6, 18], name: 'जितिया पर्व', kind: RELIGIOUS, holiday: 'scoped', scope: 'जितिया मनाउने महिला', key: 'jitiya'},
            {date: [6, 25], name: 'घटस्थापना', kind: RELIGIOUS, holiday: 'nationwide', key: 'ghatasthapana'},
            {date: [6, 31], to: [7, 6], name: 'बडादशैँ', kind: RELIGIOUS, holiday: 'nationwide', key: 'dashain'},
            {date: [6, 31], name: 'फुलपाति', kind: RELIGIOUS, key: 'fulpati'},
            {date: [7, 1], name: 'महाष्टमी', kind: RELIGIOUS, key: 'maha-ashtami'},
            {date: [7, 3], name: 'महानवमी', kind: RELIGIOUS, key: 'maha-navami'},
            {date: [7, 3], name: 'विजया दशमी', kind: RELIGIOUS, key: 'vijaya-dashami'},
            {date: [7, 20], name: 'धन्त्रयोदशी', kind: RELIGIOUS, key: 'dhan-trayodashi'},
            {date: [7, 21], name: 'कागतिहार', kind: RELIGIOUS, key: 'kag-tihar'},
            {date: [7, 22], to: [7, 26], name: 'तिहार', kind: RELIGIOUS, holiday: 'nationwide', key: 'tihar'},
            {date: [7, 22], name: 'कुकुरतिहार · नरकचतुर्दशी', kind: RELIGIOUS, key: 'kukur-tihar'},
            {date: [7, 22], name: 'लक्ष्मीपूजा', kind: RELIGIOUS, key: 'laxmi-puja'},
            {date: [7, 23], name: 'गाईपूजा', kind: RELIGIOUS, key: 'gai-puja'},
            {date: [7, 24], name: 'गोवर्धनपूजा', kind: RELIGIOUS, key: 'govardhan-puja'},
            {date: [7, 24], name: 'म्हपूजा', kind: CULTURAL, key: 'mha-puja'},
            {date: [7, 25], name: 'भाइटीका', kind: RELIGIOUS, key: 'bhai-tika'},
            {date: [7, 25], name: 'फाल्गुनन्द जयन्ती', kind: RELIGIOUS, holiday: 'scoped', scope: 'किराँत समुदाय', key: 'phalgunanda'},
            {date: [7, 29], name: 'छठपर्व', kind: RELIGIOUS, holiday: 'nationwide', key: 'chhath'},
            {date: [8, 17], name: 'अन्तर्राष्ट्रिय दिव्याङ्ग दिवस', kind: NATIONAL, holiday: 'scoped', scope: 'दिव्याङ्ग व्यक्ति', key: 'disability-day'},
            {date: [9, 9], name: 'धान्यपूर्णिमा', kind: RELIGIOUS, holiday: 'nationwide', key: 'dhanya-purnima'},
            {date: [9, 9], name: 'उधौली', kind: CULTURAL, holiday: 'nationwide', key: 'udhauli'},
            {date: [9, 9], name: 'योमारी पुन्हि', kind: CULTURAL, holiday: 'nationwide', key: 'yomari-punhi'},
            {date: [9, 10], name: 'क्रिसमस', kind: RELIGIOUS, holiday: 'nationwide', key: 'christmas'},
            {date: [9, 15], name: 'तमु ल्होसार', kind: CULTURAL, holiday: 'nationwide', key: 'tamu-lhosar'},
            {date: [9, 27], name: 'पृथ्वीजयन्ती · राष्ट्रिय एकता दिवस', kind: NATIONAL, holiday: 'nationwide', key: 'prithvi-jayanti'},
            {date: [10, 1], name: 'माघे संक्रान्ति', kind: RELIGIOUS, holiday: 'nationwide', key: 'maghe-sankranti'},
            {date: [10, 16], name: 'शहीद दिवस', kind: NATIONAL, holiday: 'nationwide', key: 'martyrs-day'},
            {date: [10, 24], name: 'सोनाम ल्होसार', kind: CULTURAL, holiday: 'nationwide', key: 'sonam-lhosar'},
            {date: [10, 28], name: 'वसन्त पञ्चमी', kind: RELIGIOUS, holiday: 'scoped', scope: 'शैक्षिक संस्था', key: 'basanta-panchami'},
            {date: [11, 7], name: 'प्रजातन्त्र दिवस', kind: NATIONAL, holiday: 'nationwide', key: 'democracy-day'},
            {date: [11, 22], name: 'महाशिवरात्रि', kind: RELIGIOUS, holiday: 'nationwide', key: 'shivaratri'},
            {date: [11, 24], name: 'अन्तर्राष्ट्रिय महिला दिवस', kind: NATIONAL, holiday: 'scoped', scope: 'महिला कर्मचारी', key: 'womens-day'},
            {date: [11, 25], name: 'ग्याल्पो ल्होसार', kind: CULTURAL, holiday: 'nationwide', key: 'gyalpo-lhosar'},
            {date: [12, 7], name: 'फागु पूर्णिमा', kind: RELIGIOUS, holiday: 'scoped', scope: 'पहाड तथा हिमालका ५६ जिल्ला', key: 'fagu-purnima'},
            {date: [12, 8], name: 'तराई होली', kind: RELIGIOUS, holiday: 'scoped', scope: 'तराईका २१ जिल्ला', key: 'holi-terai'},
            {date: [12, 23], name: 'घोडेजात्रा', kind: CULTURAL, holiday: 'scoped', scope: 'काठमाडौं उपत्यका', key: 'ghode-jatra'},
        ],
    },
};

// Days the state marks every year on the same date, in Bikram Sambat. The
// holiday status of each is whatever the year's gazette says.
export const FIXED_DAYS = [
    {date: [1, 1], name: 'नववर्ष', kind: NATIONAL, key: 'new-year'},
    {date: [2, 15], name: 'गणतन्त्र दिवस', kind: NATIONAL, key: 'republic-day'},
    {date: [6, 3], name: 'संविधान दिवस', kind: NATIONAL, key: 'constitution-day'},
    {date: [9, 27], name: 'पृथ्वीजयन्ती · राष्ट्रिय एकता दिवस', kind: NATIONAL, key: 'prithvi-jayanti'},
    {date: [10, 1], name: 'माघे संक्रान्ति', kind: RELIGIOUS, key: 'maghe-sankranti'},
    {date: [10, 16], name: 'शहीद दिवस', kind: NATIONAL, key: 'martyrs-day'},
    {date: [11, 7], name: 'प्रजातन्त्र दिवस', kind: NATIONAL, key: 'democracy-day'},
];

// The same, but pinned to the Gregorian calendar.
export const FIXED_GREGORIAN_DAYS = [
    {date: [3, 8], name: 'अन्तर्राष्ट्रिय महिला दिवस', kind: NATIONAL, key: 'womens-day'},
    {date: [5, 1], name: 'श्रमिक दिवस', kind: NATIONAL, key: 'labour-day'},
    {date: [12, 3], name: 'अन्तर्राष्ट्रिय दिव्याङ्ग दिवस', kind: NATIONAL, key: 'disability-day'},
    {date: [12, 25], name: 'क्रिसमस', kind: RELIGIOUS, key: 'christmas'},
];
