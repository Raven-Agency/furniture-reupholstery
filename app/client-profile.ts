export type ContactChannel = { label: string; href: string };

export type ClientContact = {
  address: string;
  methods: ContactChannel[];
  whatsApp?: string;
};

export type ClientProject = {
  title: string;
  detail: string;
  before: string;
  after: string;
  captions: string[];
  heading?: string;
  ratios?: number[];
  comparison: boolean;
  illustrative: boolean;
};

export type ClientProfile = {
  background: string;
  key: string;
  id: string;
  name: string;
  wordmark: string;
  title: string;
  logo: string | null;
  project: ClientProject;
  serviceList: string;
  serviceSummary?: string;
  cards: { id: string; fixture: boolean; title: string; image: string; item: string; detail: string }[];
  expanded: boolean;
  priceTitle: string;
  prices: { id: string; title: string; amount: string; item: string; fixture: boolean }[];
  priceNote: string;
  materials: { id: string; title: string; detail: string; image: string; fixture: boolean }[];
  businessTitle: string;
  businessCopy: string;
  business: boolean;
  conditions: string;
  warranty: string | null;
  questions: string[][];
  reviews: { id: string; quote: string; fixture: boolean; sourceLabel?: string }[];
  contact: ClientContact;
  primaryIntent: string;
  intents: string[];
  formItems: string[];
};
