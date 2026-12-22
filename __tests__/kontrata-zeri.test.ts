// What the screen reader is told (src/kontrata/zeri.ts): once, without the words of the button beside it, and in turn on an iPhone.
import { AccessibilityInfo, Platform } from 'react-native';
import { perqendro, thuaj } from '../src/kontrata/zeri';

const info = AccessibilityInfo as unknown as Record<string, jest.Mock | undefined>;
const emri = Platform.OS === 'ios' ? 'announceForAccessibilityWithOptions' : 'announceForAccessibility';
let ora = 1_000_000;
beforeEach(() => {
  info.announceForAccessibility = jest.fn();
  info.announceForAccessibilityWithOptions = jest.fn();
  info.sendAccessibilityEvent = jest.fn();
  ora += 60_000;
  jest.spyOn(Date, 'now').mockImplementation(() => ora);
});
afterEach(() => { jest.restoreAllMocks(); });
const thene = () => info[emri]!.mock.calls.map((x) => x[0] as string);

test('says the words, without "Provo përsëri" and never an empty text', () => {
  thuaj('Rafti nuk u hap. Provo përsëri.');
  thuaj('');
  thuaj('   ');
  thuaj(null);
  expect(thene()).toEqual(['Rafti nuk u hap.']);
});

test('a screen and one of its parts saying the same thing are heard once; the same thing later is news again', () => {
  thuaj('«Hija» u shtua në raft.');
  ora += 300;
  thuaj('«Hija» u shtua në raft.');
  expect(thene()).toHaveLength(1);
  ora += 5000;
  thuaj('«Hija» u shtua në raft.');
  expect(thene()).toHaveLength(2);
  thuaj('«Hija» u hoq nga rafti.');
  thuaj('«Hija» u shtua në raft.');
  expect(thene()).toHaveLength(4);
});

test('on an iPhone the words wait their turn', () => {
  thuaj('Hapi 2 nga 4.');
  if (Platform.OS === 'ios') expect(info.announceForAccessibilityWithOptions).toHaveBeenCalledWith('Hapi 2 nga 4.', { queue: true });
  else expect(info.announceForAccessibility).toHaveBeenCalledWith('Hapi 2 nga 4.');
});

test('nothing to stand on, or the web page: the focus is left alone', () => {
  perqendro(null);
  if (Platform.OS === 'web') perqendro({} as never);
  expect(info.sendAccessibilityEvent).not.toHaveBeenCalled();
});
