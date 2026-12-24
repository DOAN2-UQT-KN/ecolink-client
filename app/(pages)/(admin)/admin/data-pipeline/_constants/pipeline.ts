/**
 * Snapshot of how the training data of the trash risk model was collected, taken from the
 * dumpsite-risk project (docs and data_vn/ files of 2026-12-01). Labels are i18n keys;
 * `example` values are real data and stay untranslated.
 */
export const SNAPSHOT_DATE = '2026-12-01';

export interface PipelineStep {
  id: string;
  title: string;
  /** What this step leaves behind, e.g. 1908 "unique points". */
  output: number;
  outputLabel: string;
  how: string[];
  tools: string[];
  example: { label: string; value: string; href?: string }[];
}

const ARTICLE_URL =
  'https://tuoitre.vn/plo/bai-rac-tu-phat-keo-dai-gan-100-m-ven-duong-pham-van-dong-109887782.htm';

export const PIPELINE_STEPS: PipelineStep[] = [
  {
    id: 'queries',
    title: 'Generate search queries',
    output: 20626,
    outputLabel: 'search queries',
    how: [
      'Start with 9 fixed phrases for each province.',
      'Claude writes more queries for each province by topic.',
      'Claude lists the districts, wards and communes, with 4 queries for each.',
    ],
    tools: ['Claude', 'gen_queries.py', 'gen_district_queries.py'],
    example: [
      { label: 'Fixed phrase', value: 'bãi rác tự phát TP Hồ Chí Minh' },
      { label: 'By commune', value: 'đổ rác trộm xã Tân Nhựt TP Hồ Chí Minh' },
    ],
  },
  {
    id: 'articles',
    title: 'Find news articles',
    output: 2029,
    outputLabel: 'articles that mention a location',
    how: [
      'Search Google News with every query; Bing News was added in round 6.',
      'Download each article and keep its text.',
    ],
    tools: ['Google News RSS', 'Bing News RSS', 'crawl_vn.py'],
    example: [{ label: 'Article', value: 'tuoitre.vn', href: ARTICLE_URL }],
  },
  {
    id: 'extract',
    title: 'Extract addresses',
    output: 12575,
    outputLabel: 'raw rows',
    how: [
      'Claude reads the article and returns each location: address, type and source sentence.',
      'It skips official landfills and places that are only a city or district name.',
      'The same location can appear many times because several rounds find the same article.',
    ],
    tools: ['Claude Haiku'],
    example: [
      { label: 'Address', value: 'số 2A đường Phạm Văn Đồng, phường Thủ Đức' },
      { label: 'Type', value: 'bãi rác tự phát (dump)' },
    ],
  },
  {
    id: 'geocode',
    title: 'Get coordinates',
    output: 8087,
    outputLabel: 'rows with coordinates',
    how: [
      'Turn each address into coordinates, at most 1 request per second.',
      'Mark weak matches so they can be left out of training.',
    ],
    tools: ['Nominatim', 'Photon'],
    example: [
      {
        label: 'Coordinates',
        value: '10.83700, 106.73333',
        href: 'https://www.google.com/maps?q=10.8369965,106.7333291',
      },
    ],
  },
  {
    id: 'clean',
    title: 'Clean and merge',
    output: 1908,
    outputLabel: 'unique points',
    how: [
      'Remove official landfills that slipped through.',
      'Merge points within 100 m of each other.',
      'Add the points collected by hand in Ho Chi Minh City and Hanoi.',
    ],
    tools: ['merge_all.py'],
    example: [{ label: 'Merged', value: '3 → 1' }],
  },
  {
    id: 'dataset',
    title: 'Build the dataset',
    output: 2053,
    outputLabel: 'training samples',
    how: [
      'Keep dumps and construction waste with reliable coordinates: 1,028 points.',
      'For each one, add a background point about 1 km away and equally close to a main road: 1,025 points.',
      'Compute 7 features: distance to main road, market, canal and entertainment; number of markets and restaurants; population density.',
    ],
    tools: ['OpenStreetMap', 'WorldPop', 'build_national_dataset.py'],
    example: [
      { label: 'Distance to main road', value: '42 m' },
      { label: 'Distance to market', value: '826 m' },
      { label: 'Distance to canal', value: '435 m' },
      { label: 'Population density', value: '15.244 /km²' },
    ],
  },
  {
    id: 'train',
    title: 'Train and compare',
    output: 7,
    outputLabel: 'models compared',
    how: [
      'Split by 10 km blocks: 70% to train, 15% to choose settings, 15% to test.',
      'Repeat with 10 different splits and average the scores.',
    ],
    tools: ['scikit-learn', 'LightGBM', 'XGBoost', 'compare_all_models.py'],
    example: [{ label: 'Part of the split', value: 'train' }],
  },
];

export const FUNNEL = [
  { label: 'Raw rows', value: 12575, note: 'Every location extracted, repeats included' },
  { label: 'With coordinates', value: 8087, note: 'The address was found on the map' },
  { label: 'Unique points', value: 1908, note: 'Merged within 100 m, official landfills removed' },
  { label: 'Used for training', value: 1028, note: 'Dumps and construction waste with reliable coordinates' },
];

/** Total unique points after each round (merged within 250 m, unlike the funnel above). */
export const ROUNDS = [
  { label: 'Round 1: fixed phrases', value: 935 },
  { label: 'Round 2: queries by topic', value: 1241 },
  { label: 'Rounds 3-4: new angles, by district', value: 1651 },
  { label: 'Round 5: wards and communes of 14 large provinces', value: 1786 },
];

/** Mean test AUC over 10 splits (compare_all_models.csv). */
export const MODELS = [
  { name: 'XGBoost', random: 0.725, matched: 0.573 },
  { name: 'Random Forest', random: 0.722, matched: 0.571 },
  { name: 'SVM (RBF)', random: 0.719, matched: 0.565 },
  { name: 'LightGBM', random: 0.73, matched: 0.562 },
  { name: 'Logistic Regression', random: 0.695, matched: 0.537 },
  { name: 'AdaBoost', random: 0.72, matched: 0.534 },
  { name: 'Decision Tree', random: 0.707, matched: 0.526 },
];

export const LIMITS = [
  'News coverage is uneven: Hanoi and Ho Chi Minh City hold 44% of the points.',
  'Coordinates come from addresses, so they are only accurate to the street.',
  'Background points are generated, not checked to be clean.',
  'The best AUC is 0.57 (0.5 is guessing), so the forecast only suggests where to check.',
];
