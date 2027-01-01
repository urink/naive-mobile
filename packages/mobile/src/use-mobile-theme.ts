import { computed } from 'vue'
import { useThemeVars } from 'naive-ui'

export function useMobileTheme() {
  const theme = useThemeVars()
  return computed(() => ({
    '--nm-primary': theme.value.primaryColor,
    '--nm-primary-hover': theme.value.primaryColorHover,
    '--nm-text': theme.value.textColor2,
    '--nm-title': theme.value.textColor1,
    '--nm-muted': theme.value.textColor3,
    '--nm-disabled': theme.value.textColorDisabled,
    '--nm-border': theme.value.dividerColor,
    '--nm-surface': theme.value.cardColor,
    '--nm-background': theme.value.bodyColor,
    '--nm-hover': theme.value.hoverColor,
    '--nm-error': theme.value.errorColor,
    '--nm-success': theme.value.successColor,
    '--nm-info': theme.value.infoColor,
    '--nm-warning': theme.value.warningColor,
    '--nm-radius': theme.value.borderRadius,
    '--nm-font': theme.value.fontFamily
  }))
}
