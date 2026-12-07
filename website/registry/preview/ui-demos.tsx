// The UI components' preview pages: each component's demo on the padded canvas.

import * as React from "react"

import { UiCanvas } from "./canvas"
import ButtonDemo from "../ui/demos/button"
import InputDemo from "../ui/demos/input"
import TextareaDemo from "../ui/demos/textarea"
import SelectDemo from "../ui/demos/select"
import ComboboxDemo from "../ui/demos/combobox"
import SwitchDemo from "../ui/demos/switch"
import CheckboxDemo from "../ui/demos/checkbox"
import RadioGroupDemo from "../ui/demos/radio-group"
import SegmentedControlDemo from "../ui/demos/segmented-control"
import SliderDemo from "../ui/demos/slider"
import OtpInputDemo from "../ui/demos/otp-input"
import DatePickerDemo from "../ui/demos/date-picker"
import FileUploadDemo from "../ui/demos/file-upload"
import DialogDemo from "../ui/demos/dialog"
import DrawerDemo from "../ui/demos/drawer"
import DropdownMenuDemo from "../ui/demos/dropdown-menu"
import CommandPaletteDemo from "../ui/demos/command-palette"
import TooltipDemo from "../ui/demos/tooltip"
import ToastDemo from "../ui/demos/toast"
import TabsDemo from "../ui/demos/tabs"
import AccordionDemo from "../ui/demos/accordion"
import BreadcrumbDemo from "../ui/demos/breadcrumb"
import PaginationDemo from "../ui/demos/pagination"
import SidebarShellDemo from "../ui/demos/sidebar-shell"
import DataTableDemo from "../ui/demos/data-table"
import StatCardsDemo from "../ui/demos/stat-cards"
import ChartCardDemo from "../ui/demos/chart-card"
import NotificationListDemo from "../ui/demos/notification-list"
import AvatarGroupDemo from "../ui/demos/avatar-group"
import BadgeDemo from "../ui/demos/badge"
import KbdDemo from "../ui/demos/kbd"
import SkeletonDemo from "../ui/demos/skeleton"
import EmptyStateDemo from "../ui/demos/empty-state"
import SignInDemo from "../ui/demos/sign-in"
import SignUpDemo from "../ui/demos/sign-up"
import OnboardingStepsDemo from "../ui/demos/onboarding-steps"
import SettingsPageDemo from "../ui/demos/settings-page"
import UnsavedChangesBarDemo from "../ui/demos/unsaved-changes-bar"
import TeamMembersDemo from "../ui/demos/team-members"
import PromptInputDemo from "../ui/demos/prompt-input"
import AiThreadDemo from "../ui/demos/ai-thread"
import BillingCardDemo from "../ui/demos/billing-card"

export const uiDemos: Record<string, React.ReactNode> = {
  "button": <UiCanvas><ButtonDemo /></UiCanvas>,
  "input": <UiCanvas><InputDemo /></UiCanvas>,
  "textarea": <UiCanvas><TextareaDemo /></UiCanvas>,
  "select": <UiCanvas><SelectDemo /></UiCanvas>,
  "combobox": <UiCanvas><ComboboxDemo /></UiCanvas>,
  "switch": <UiCanvas><SwitchDemo /></UiCanvas>,
  "checkbox": <UiCanvas><CheckboxDemo /></UiCanvas>,
  "radio-group": <UiCanvas><RadioGroupDemo /></UiCanvas>,
  "segmented-control": <UiCanvas><SegmentedControlDemo /></UiCanvas>,
  "slider": <UiCanvas><SliderDemo /></UiCanvas>,
  "otp-input": <UiCanvas><OtpInputDemo /></UiCanvas>,
  "date-picker": <UiCanvas><DatePickerDemo /></UiCanvas>,
  "file-upload": <UiCanvas><FileUploadDemo /></UiCanvas>,
  "dialog": <UiCanvas><DialogDemo /></UiCanvas>,
  "drawer": <UiCanvas><DrawerDemo /></UiCanvas>,
  "dropdown-menu": <UiCanvas><DropdownMenuDemo /></UiCanvas>,
  "command-palette": <UiCanvas><CommandPaletteDemo /></UiCanvas>,
  "tooltip": <UiCanvas><TooltipDemo /></UiCanvas>,
  "toast": <UiCanvas><ToastDemo /></UiCanvas>,
  "tabs": <UiCanvas><TabsDemo /></UiCanvas>,
  "accordion": <UiCanvas><AccordionDemo /></UiCanvas>,
  "breadcrumb": <UiCanvas><BreadcrumbDemo /></UiCanvas>,
  "pagination": <UiCanvas><PaginationDemo /></UiCanvas>,
  "sidebar-shell": <UiCanvas><SidebarShellDemo /></UiCanvas>,
  "data-table": <UiCanvas><DataTableDemo /></UiCanvas>,
  "stat-cards": <UiCanvas><StatCardsDemo /></UiCanvas>,
  "chart-card": <UiCanvas><ChartCardDemo /></UiCanvas>,
  "notification-list": <UiCanvas><NotificationListDemo /></UiCanvas>,
  "avatar-group": <UiCanvas><AvatarGroupDemo /></UiCanvas>,
  "badge": <UiCanvas><BadgeDemo /></UiCanvas>,
  "kbd": <UiCanvas><KbdDemo /></UiCanvas>,
  "skeleton": <UiCanvas><SkeletonDemo /></UiCanvas>,
  "empty-state": <UiCanvas><EmptyStateDemo /></UiCanvas>,
  "sign-in": <UiCanvas><SignInDemo /></UiCanvas>,
  "sign-up": <UiCanvas><SignUpDemo /></UiCanvas>,
  "onboarding-steps": <UiCanvas><OnboardingStepsDemo /></UiCanvas>,
  "settings-page": <UiCanvas><SettingsPageDemo /></UiCanvas>,
  "unsaved-changes-bar": <UiCanvas><UnsavedChangesBarDemo /></UiCanvas>,
  "team-members": <UiCanvas><TeamMembersDemo /></UiCanvas>,
  "prompt-input": <UiCanvas><PromptInputDemo /></UiCanvas>,
  "ai-thread": <UiCanvas><AiThreadDemo /></UiCanvas>,
  "billing-card": <UiCanvas><BillingCardDemo /></UiCanvas>,
}
