import type { ITrainingData } from '@/apis/training-data/models/trainingData';

/**
 * How the training data of the trash risk model was collected (dumpsite-risk project).
 * The numbers come from the active dataset in the database; labels are i18n keys and
 * `example` values are real data that stay untranslated.
 */

export interface PipelineStep {
  id: string;
  title: string;
  /** What this step leaves behind, e.g. 1908 "unique points". */
  output: (d: ITrainingData) => number;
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
    output: (d) => d.stats.queries,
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
    output: (d) => d.stats.articles,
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
    output: (d) => d.stats.raw_rows,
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
    output: (d) => d.stats.geocoded_rows,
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
    output: (d) => d.points,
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
    output: (d) => d.dump_samples + d.background_samples,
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
    output: (d) => new Set(d.models.map((m) => m.model)).size,
    outputLabel: 'models compared',
    how: [
      'Split by 10 km blocks: 70% to train, 15% to choose settings, 15% to test.',
      'Repeat with 10 different splits and average the scores.',
    ],
    tools: ['scikit-learn', 'LightGBM', 'XGBoost', 'compare_all_models.py'],
    example: [{ label: 'Part of the split', value: 'train' }],
  },
];

export const getFunnel = (d: ITrainingData) => [
  { label: 'Raw rows', value: d.stats.raw_rows, note: 'Every location extracted, repeats included' },
  { label: 'With coordinates', value: d.stats.geocoded_rows, note: 'The address was found on the map' },
  { label: 'Unique points', value: d.points, note: 'Merged within 100 m, official landfills removed' },
  { label: 'Used for training', value: d.dump_samples, note: 'Dumps and construction waste with reliable coordinates' },
];

export const MODEL_NAMES: Record<string, string> = {
  xgboost: 'XGBoost',
  random_forest: 'Random Forest',
  svm: 'SVM (RBF)',
  lightgbm: 'LightGBM',
  logistic: 'Logistic Regression',
  adaboost: 'AdaBoost',
  mot_cay: 'Decision Tree',
};

/** One row per model, best on the fair (matched) test first. */
export function getModelRows(d: ITrainingData) {
  const score = (model: string, background: string) =>
    d.models.find((m) => m.model === model && m.background === background)?.auc_test ?? 0;
  return [...new Set(d.models.map((m) => m.model))]
    .map((m) => ({ name: MODEL_NAMES[m] ?? m, random: score(m, 'random'), matched: score(m, 'matched') }))
    .sort((a, b) => b.matched - a.matched);
}

const MODEL_SCORES: [model: string, random: number, matched: number][] = [
  ['xgboost', 0.725, 0.573],
  ['random_forest', 0.722, 0.571],
  ['svm', 0.719, 0.565],
  ['lightgbm', 0.73, 0.562],
  ['logistic', 0.695, 0.537],
  ['adaboost', 0.72, 0.534],
  ['mot_cay', 0.707, 0.526],
];

/** Shown, with a notice, while the API has no dataset to give. */
export const SNAPSHOT: ITrainingData = {
  version: 'vn-2026-12-01',
  collected_at: '2026-12-01',
  stats: {
    queries: 20626,
    articles: 2029,
    raw_rows: 12575,
    geocoded_rows: 8087,
    // Total unique points after each round, merged within 250 m (unlike `points`, 100 m).
    rounds: [
      { name: 'Round 1: fixed phrases', points: 935 },
      { name: 'Round 2: queries by topic', points: 1241 },
      { name: 'Rounds 3-4: new angles, by district', points: 1651 },
      { name: 'Round 5: wards and communes of 14 large provinces', points: 1786 },
    ],
  },
  provinces: 48,
  points: 1908,
  dump_samples: 1028,
  background_samples: 1025,
  models: MODEL_SCORES.flatMap(([model, random, matched]) => [
    { model, background: 'random' as const, auc_test: random },
    { model, background: 'matched' as const, auc_test: matched },
  ]),
};

export const LIMITS = [
  'News coverage is uneven: Hanoi and Ho Chi Minh City hold 44% of the points.',
  'Coordinates come from addresses, so they are only accurate to the street.',
  'Background points are generated, not checked to be clean.',
  'The best AUC is 0.57 (0.5 is guessing), so the forecast only suggests where to check.',
];
