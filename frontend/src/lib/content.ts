/**
 * Ilova matnlari. Kvadrat qavsdagi [ ... ] joylarni mijoz o'zining haqiqiy ma'lumotlari bilan to'ldiradi.
 */
export const content = {
  /** Haqiqiy mijozlar soni (masalan, 1200). null bo'lsa joy-to'ldirgich ko'rsatiladi. */
  customersCount: null as number | null,

  onboarding: {
    slides: [
      {
        title: 'Kerakli telefonni izlab charchadingizmi?',
        text: "Modellar, narxlar va xususiyatlar — bitta ilovada. Do'konga bormasdan tanlang.",
      },
      {
        title: 'Bu qanday ishlaydi?',
        text: '1-2-3 qadamda hammasi tayyor.',
      },
      {
        title: "Siz ham qo'shiling!",
        text: '', // customersCount asosida to'ldiriladi
      },
    ],
    customersPlaceholder: '[Mijozlar soni]+ mijoz allaqachon biz bilan.',
    next: 'Keyingi',
    start: 'Boshlash',
    skip: "O'tkazib yuborish",
  },

  steps: [
    { title: 'Tanlang', text: 'Katalogdan telefon' },
    { title: "Qo'shing", text: 'Savatchaga bir bosishda' },
    { title: 'Buyurtma bering', text: "Menejer qo'ng'iroq qiladi" },
  ],

  hero: {
    eyebrow: 'Katalog',
    title: 'Yangi telefon —\nbir necha bosishda',
    text: "Narxlar va xususiyatlarni solishtiring, buyurtma bering — qolganini menejer hal qiladi.",
    cta: "Katalogni ko'rish",
  },
};

export function customersText(): string {
  return content.customersCount
    ? `${content.customersCount.toLocaleString('ru-RU')}+ mijoz allaqachon biz bilan.`
    : content.onboarding.customersPlaceholder;
}
