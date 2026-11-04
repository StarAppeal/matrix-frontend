// The first render in a suite pulls in react-native-paper and friends cold; on the
// loaded CI runner (all suites in parallel inside docker build) that alone can exceed
// jest's 5 s default, so give every test more headroom
jest.setTimeout(30_000);

// Icon fonts are loaded through expo-asset, which has no asset registry in jest
const Icon = () => null;
Icon.glyphMap = {};

jest.mock('@expo/vector-icons', () => ({
    __esModule: true,
    Feather: Icon,
    MaterialCommunityIcons: Icon,
}));
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => ({ __esModule: true, default: Icon }));
