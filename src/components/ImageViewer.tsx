import { Image, type ImageSource } from "expo-image";

type Props = {
    imgSource: ImageSource;
    className?: string;
};

export default function ImageViewer({ imgSource, className }: Props) {
    return (
        <Image
            source={imgSource}
            // Square like the matrix; contain so pixel art isn't cropped
            contentFit="contain"
            className={`w-40 h-40 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark ${className || ''}`}
        />
    );
}

