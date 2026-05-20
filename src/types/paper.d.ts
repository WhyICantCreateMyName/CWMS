import "react-native-paper";
import "react-native-svg";

declare module "react-native-paper" {
    interface ButtonProps {
        className?: string;
    }
    interface TextInputProps {
        className?: string;
    }
    interface CardProps {
        className?: string;
    }
    interface TextProps {
        className?: string;
    }
    interface TitleProps {
        className?: string;
    }
    interface ParagraphProps {
        className?: string;
    }
    interface DividerProps {
        className?: string;
    }
    interface SnackbarProps {
        className?: string;
    }
    interface ChipProps {
        className?: string;
    }
    interface SurfaceProps {
        className?: string;
    }
    interface HelperTextProps {
        className?: string;
    }
}

declare module "react-native-svg" {
    interface SvgProps {
        className?: string;
    }
}
