// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native";

type MaterialIconName = ComponentProps<typeof MaterialIcons>["name"];
type IconSymbolName = keyof typeof MAPPING;

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING = {
  "house.fill": "home",
  "paperplane.fill": "send",
  "chevron.left.forwardslash.chevron.right": "code",
  "chevron.right": "chevron-right",
  "calendar": "event",
  "dollarsign.circle.fill": "attach-money",
  "person.2.fill": "people",
  "ellipsis.circle.fill": "more-horiz",
  "plus": "add",
  "scissors": "content-cut",
  "person.fill": "person",
  "chart.bar.fill": "bar-chart",
  "gearshape.fill": "settings",
  "checkmark.circle.fill": "check-circle",
  "xmark.circle.fill": "cancel",
  "clock.fill": "schedule",
  "phone.fill": "phone",
  "envelope.fill": "email",
  "pencil": "edit",
  "trash.fill": "delete",
  "arrow.left": "arrow-back",
  "percent": "percent",
  "bell.fill": "notifications",
  "bell.badge.fill": "notifications-active",
  "checkmark": "check",
  "speaker.wave.2.fill": "volume-up",
  "exclamationmark.triangle.fill": "warning",
  "gift.fill": "card-giftcard",
  "star.fill": "star",
  "crown.fill": "workspace-premium",
  "circle": "radio-button-unchecked",
  "arrow.up.circle.fill": "arrow-circle-up",
  "trophy.fill": "emoji-events",
  "doc.on.doc": "content-copy",
  "square.and.arrow.up": "share",
  "person.fill.questionmark": "help-outline",
  "link": "link",
  "qrcode": "qr-code",
  "doc.text": "description",
  "printer": "print",
  "doc.text.fill": "description",
  "square.and.arrow.up.fill": "upload",
  "square.and.arrow.down.fill": "download",
  "clock.arrow.circlepath": "history",
  "externaldrive.fill": "storage",
  "icloud.fill": "cloud",
  "eye.fill": "visibility",
  "doc.on.doc.fill": "content-copy",
  "lightbulb.fill": "lightbulb",
  "calendar.badge.exclamationmark": "event-busy",
  "sun.max.fill": "light-mode",
  "moon.fill": "dark-mode",
  "gear": "settings",
  "photo": "photo",
  "plus.circle.fill": "add-circle",
  
  "lock.fill": "lock",
  "key.fill": "vpn-key",
  "camera.fill": "photo-camera",
  "xmark": "close",
  "chevron.left": "chevron-left",
  "trash": "delete",
  "repeat": "repeat",
  "repeat.circle.fill": "loop",
  "star": "star-border",
  "star.leadinghalf.filled": "star-half",
  "heart.fill": "favorite",
  "arrow.up": "arrow-upward",
  "arrow.down": "arrow-downward",
  "person.3.fill": "groups",
  "person.circle": "account-circle",
  "person.badge.clock.fill": "person-search",
  "paintbrush.fill": "brush",
  "paintpalette.fill": "palette",
  "arrow.right.circle.fill": "arrow-forward",
  "door.left.hand.open": "login",
  "rectangle.portrait.and.arrow.right": "logout",
  "arrow.counterclockwise": "restore",
  "info.circle.fill": "info",
  "arrow.up.doc.fill": "upload-file",
  "arrow.down.doc.fill": "download",
  "doc.fill": "insert-drive-file",
  "icloud.and.arrow.up.fill": "cloud-upload",
  "icloud.and.arrow.down.fill": "cloud-download",
  "person.badge.plus": "person-add",
  "chevron.up": "expand-less",
  "chevron.down": "expand-more",
  "building.2.fill": "business",
  "building.fill": "store",
  "mappin.circle.fill": "place",
  "map.fill": "map",
  "network": "hub",
  "chart.pie.fill": "pie-chart",
  "arrow.triangle.swap": "swap-horiz",
  "rectangle.stack.fill": "layers",
  "folder.fill": "folder",
  "location.fill": "location-on",
  "cube.fill": "inventory-2",
  "cube.box.fill": "inventory",
  "shippingbox.fill": "local-shipping",
  "cart.fill": "shopping-cart",
  "bag.fill": "shopping-bag",
  "drop.fill": "water-drop",
  "face.smiling": "face",
  "sparkles": "auto-awesome",
  "barcode": "qr-code-scanner",
  "tag.fill": "local-offer",
  "minus.circle.fill": "remove-circle",
  "arrow.up.arrow.down": "swap-vert",
  "exclamationmark.circle.fill": "error",
  "magnifyingglass": "search",
  "line.3.horizontal.decrease": "filter-list",
  "chart.line.uptrend.xyaxis": "trending-up",
  "chart.line.downtrend.xyaxis": "trending-down",
  "chart.xyaxis.line": "show-chart",
  "arrow.up.right": "call-made",
  "arrow.down.right": "call-received",
  "target": "gps-fixed",
  "megaphone.fill": "campaign",
  "rectangle.and.pencil.and.ellipsis": "analytics",
  "waveform.path.ecg": "insights",
  "point.topleft.down.curvedto.point.bottomright.up": "timeline",
  "funnel.fill": "filter-alt",
  "percent.circle.fill": "percent",
  "hand.thumbsup.fill": "thumb-up",
  "hand.thumbsdown.fill": "thumb-down",
  "clock": "schedule",
  "message.fill": "message",
  "exclamationmark.triangle": "warning",
} satisfies Record<string, MaterialIconName>;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
