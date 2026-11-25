import { Box, Skeleton, Typography, useMediaQuery, useTheme } from "@mui/material";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { DataGrid } from "@mui/x-data-grid";

import type { DataGridProps, GridColumnVisibilityModel, GridValidRowModel } from "@mui/x-data-grid";
import type { Breakpoint, SxProps, Theme } from "@mui/material";

type ColumnBreakpoint = Exclude<Breakpoint, "xs">;

interface AppDataGridProps<R extends GridValidRowModel> extends DataGridProps<R> {
  emptyMessage?: string;
  minHeight?: number;
  desktopHeight?: string;
  /**
   * Hides secondary columns on narrow screens. Maps a column field to the
   * smallest breakpoint where it becomes visible, e.g. `{ email: "md" }`
   * shows the email column only from `md` up.
   */
  showColumnsFrom?: Record<string, ColumnBreakpoint>;
}

const ROW_HEIGHT = 48;
const GRID_CHROME = 44 + 52;
const MIN_VISIBLE_ROWS = 3;
const PHONE_MIN_COLUMN_WIDTH = 110;

export function AppDataGrid<R extends GridValidRowModel>({
  emptyMessage = "No hay registros para mostrar.",
  minHeight = 200,
  desktopHeight = "calc(100vh - 220px)",
  pageSizeOptions = [12, 24, 48],
  disableRowSelectionOnClick = true,
  showColumnsFrom,
  slots,
  sx,
  initialState,
  ...props
}: AppDataGridProps<R>) {
  const theme = useTheme();
  const isBelow: Record<ColumnBreakpoint, boolean> = {
    sm: useMediaQuery(theme.breakpoints.down("sm")),
    md: useMediaQuery(theme.breakpoints.down("md")),
    lg: useMediaQuery(theme.breakpoints.down("lg")),
    xl: useMediaQuery(theme.breakpoints.down("xl")),
  };

  const responsiveVisibility: GridColumnVisibilityModel = {};
  Object.entries(showColumnsFrom ?? {}).forEach(([field, breakpoint]) => {
    if (isBelow[breakpoint]) responsiveVisibility[field] = false;
  });
  const visibilityKey = Object.keys(responsiveVisibility).join("|");

  const NoRowsOverlay = () => (
    <Box
      sx={{
        height: "100%",
        minHeight: 160,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: "text.secondary",
        gap: 1,
      }}
    >
      <SearchOffIcon sx={{ fontSize: 36, color: "text.disabled" }} />
      <Typography variant="body2">{emptyMessage}</Typography>
    </Box>
  );

  const LoadingOverlay = () => (
    <Box
      data-testid="grid-loading"
      role="status"
      aria-label="Cargando"
      sx={{ width: "100%", px: 1.5, py: 1 }}
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton
          key={i}
          variant="rectangular"
          height={28}
          sx={{ my: "5px", borderRadius: "4px", bgcolor: "rgba(29, 31, 36, 0.05)" }}
        />
      ))}
    </Box>
  );

  // Phones have room for few, narrow columns: let long text wrap onto extra lines
  // instead of cutting it with an ellipsis, and let each row grow to fit.
  const wrapCells = isBelow.sm && !props.getRowHeight;
  // Flex columns without a floor shrink until text breaks letter by letter ("AB1 / 23C").
  // On phones give them a readable minimum; the grid scrolls sideways if they don't all fit.
  const columns = isBelow.sm
    ? props.columns.map((column) =>
        column.flex ? { ...column, minWidth: Math.max(column.minWidth ?? 0, PHONE_MIN_COLUMN_WIDTH) } : column,
      )
    : props.columns;
  const rowCount = props.rows?.length ?? 0;
  const visibleRows = Math.max(rowCount, MIN_VISIBLE_ROWS);
  const estimatedRowHeight = wrapCells ? ROW_HEIGHT + 16 : ROW_HEIGHT;
  const contentHeight = GRID_CHROME + visibleRows * estimatedRowHeight + 2;
  const height = `min(${contentHeight}px, ${desktopHeight})`;
  // Below lg the page header and filters stack, leaving less room above the grid.
  const compactHeight = `max(${minHeight}px, min(${contentHeight}px, calc(100dvh - 260px)))`;

  const gridSx: SxProps<Theme> = [
    {
      minWidth: 0,
      "& .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus": {
        outline: "none",
      },
      "& .MuiDataGrid-cell:focus-within, & .MuiDataGrid-columnHeader:focus-within": {
        outline: "1px solid",
        outlineColor: "primary.main",
        outlineOffset: -1,
      },
    },
    wrapCells
      ? {
          "& .MuiDataGrid-cell": {
            whiteSpace: "normal",
            // Break between words; split a single word only when it cannot fit at all.
            overflowWrap: "break-word",
            lineHeight: 1.35,
            py: 1,
            minHeight: ROW_HEIGHT,
            display: "flex",
            alignItems: "center",
          },
        }
      : {},
    ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
  ];

  return (
    <Box
      sx={{
        width: "100%",
        minWidth: 0,
        minHeight,
        height: { xs: compactHeight, lg: height },
      }}
    >
      <DataGrid
        // Remount when the hidden set changes, so the column menu stays usable afterwards.
        key={visibilityKey}
        {...props}
        columns={columns}
        initialState={{
          ...initialState,
          columns: {
            ...initialState?.columns,
            columnVisibilityModel: {
              ...initialState?.columns?.columnVisibilityModel,
              ...responsiveVisibility,
            },
          },
        }}
        {...(wrapCells && { getRowHeight: () => "auto" as const })}
        pageSizeOptions={pageSizeOptions}
        disableRowSelectionOnClick={disableRowSelectionOnClick}
        slots={{ noRowsOverlay: NoRowsOverlay, loadingOverlay: LoadingOverlay, ...slots }}
        sx={gridSx}
      />
    </Box>
  );
}
