import { cssInterop } from "nativewind";
import {
  Button,
  TextInput,
  Card,
  Text,
  Avatar,
  Checkbox,
  RadioButton,
} from "react-native-paper";
import { Svg } from "react-native-svg";

export function registerPaperInterop() {
  cssInterop(Button, { className: "style" });
  cssInterop(TextInput, { className: "style" });
  cssInterop(Card, { className: "style" });
  cssInterop(Text, { className: "style" });
  cssInterop(Avatar.Icon, { className: "style" });
  cssInterop(Avatar.Image, { className: "style" });
  cssInterop(Avatar.Text, { className: "style" });
  
  // Interop for SVG to support Tailwind colors/sizes
  cssInterop(Svg, {
    className: {
      target: "style",
      nativeStyleToProp: {
        width: true,
        height: true,
        fill: true,
        stroke: true,
        strokeWidth: true,
      },
    },
  } as any);
}
