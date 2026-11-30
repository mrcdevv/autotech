import {
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";

import { REPORT_PERIOD_OPTIONS } from "@/features/dashboard/utils/reportPeriod";

import type { ReportPeriodPreset } from "@/features/dashboard/utils/reportPeriod";

interface ReportPeriodFilterProps {
  preset: ReportPeriodPreset;
  customFrom: string;
  customTo: string;
  onPresetChange: (preset: ReportPeriodPreset) => void;
  onCustomFromChange: (value: string) => void;
  onCustomToChange: (value: string) => void;
}

export function ReportPeriodFilter({
  preset,
  customFrom,
  customTo,
  onPresetChange,
  onCustomFromChange,
  onCustomToChange,
}: ReportPeriodFilterProps) {
  const theme = useTheme();
  const isPhone = useMediaQuery(theme.breakpoints.down("sm"));

  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={1.5}
      alignItems={{ xs: "stretch", sm: "center" }}
      useFlexGap
      flexWrap="wrap"
    >
      {/* Five toggle buttons do not fit a phone row, so phones get a select instead. */}
      {isPhone ? (
      <TextField
        select
        size="small"
        label="Período"
        value={preset}
        onChange={(e) => onPresetChange(e.target.value as ReportPeriodPreset)}
        sx={{ bgcolor: "background.paper" }}
      >
        {REPORT_PERIOD_OPTIONS.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
      ) : (
      <ToggleButtonGroup
        exclusive
        size="small"
        aria-label="Período"
        value={preset}
        // A click on the selected option sends null: keep the current period.
        onChange={(_, value: ReportPeriodPreset | null) => value && onPresetChange(value)}
        sx={{ flexWrap: "wrap", bgcolor: "background.paper" }}
      >
        {REPORT_PERIOD_OPTIONS.map((option) => (
          <ToggleButton
            key={option.value}
            value={option.value}
            sx={{
              px: 1.75,
              textTransform: "none",
              fontWeight: 500,
              "&.Mui-selected, &.Mui-selected:hover": {
                bgcolor: "text.primary",
                color: "background.paper",
              },
            }}
          >
            {option.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      )}

      {preset === "custom" && (
        <Stack direction="row" spacing={1.5}>
          <DatePicker
            label="Desde"
            value={customFrom ? dayjs(customFrom) : null}
            maxDate={customTo ? dayjs(customTo) : undefined}
            onChange={(value) => value?.isValid() && onCustomFromChange(value.format("YYYY-MM-DD"))}
            slotProps={{ textField: { size: "small", sx: { width: { xs: "100%", sm: 160 } } } }}
          />
          <DatePicker
            label="Hasta"
            value={customTo ? dayjs(customTo) : null}
            minDate={customFrom ? dayjs(customFrom) : undefined}
            onChange={(value) => value?.isValid() && onCustomToChange(value.format("YYYY-MM-DD"))}
            slotProps={{ textField: { size: "small", sx: { width: { xs: "100%", sm: 160 } } } }}
          />
        </Stack>
      )}
    </Stack>
  );
}
