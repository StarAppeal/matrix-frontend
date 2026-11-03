// Icon fonts are loaded through expo-asset, which has no asset registry in jest
const Icon = () => null;
Icon.glyphMap = {};

jest.mock('@expo/vector-icons', () => ({
    __esModule: true,
    Feather: Icon,
    MaterialCommunityIcons: Icon,
}));
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => ({ __esModule: true, default: Icon }));
