import { useState, useEffect, useCallback } from "react";

import dayjs from "dayjs";

import { appointmentsApi } from "@/api/appointments";
import { getDateRange } from "@/features/appointments/calendarRange";

import type {
  AppointmentResponse,
  AppointmentRequest,
  AppointmentUpdateRequest,
  CalendarViewMode,
} from "@/types/appointment";

// Seven day columns do not fit on a phone, so phones open on the day view.
// Matches MUI's default `sm` breakpoint (600px).
function getInitialViewMode(): CalendarViewMode {
  const isPhone =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 599.95px)").matches;
  return isPhone ? "day" : "week";
}

export function useAppointments() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<CalendarViewMode>(getInitialViewMode);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [employeeFilter, setEmployeeFilter] = useState<number | null>(null);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const { start, end } = getDateRange(currentDate, viewMode);
      const res = await appointmentsApi.getByDateRange(
        dayjs(start).format("YYYY-MM-DDTHH:mm:ss"),
        dayjs(end).format("YYYY-MM-DDTHH:mm:ss"),
        employeeFilter ?? undefined,
      );
      setAppointments(res.data.data);
    } catch {
      setError("Error al cargar las citas");
    } finally {
      setLoading(false);
    }
  }, [currentDate, viewMode, employeeFilter]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const createAppointment = async (data: AppointmentRequest) => {
    await appointmentsApi.create(data);
    await fetchAppointments();
  };

  const updateAppointment = async (id: number, data: AppointmentUpdateRequest) => {
    await appointmentsApi.update(id, data);
    await fetchAppointments();
  };

  const rescheduleAppointment = async (id: number, startTime: string, endTime: string) => {
    const previous = appointments;
    setAppointments((list) =>
      list.map((a) => (a.id === id ? { ...a, startTime, endTime } : a)),
    );
    try {
      await appointmentsApi.update(id, { startTime, endTime });
    } catch (err) {
      setAppointments(previous);
      throw err;
    }
  };

  const deleteAppointment = async (id: number) => {
    await appointmentsApi.delete(id);
    await fetchAppointments();
  };

  const markClientArrived = async (id: number, arrived: boolean) => {
    await appointmentsApi.markClientArrived(id, arrived);
    await fetchAppointments();
  };

  const markVehicleArrived = async (id: number) => {
    await appointmentsApi.markVehicleArrived(id);
    await fetchAppointments();
  };

  const markVehiclePickedUp = async (id: number) => {
    await appointmentsApi.markVehiclePickedUp(id);
    await fetchAppointments();
  };

  const cancelAppointment = async (id: number, notifyClient = false) => {
    await appointmentsApi.cancel(id, notifyClient);
    await fetchAppointments();
  };

  return {
    appointments,
    loading,
    error,
    viewMode,
    setViewMode,
    currentDate,
    setCurrentDate,
    employeeFilter,
    setEmployeeFilter,
    createAppointment,
    updateAppointment,
    rescheduleAppointment,
    deleteAppointment,
    markClientArrived,
    markVehicleArrived,
    markVehiclePickedUp,
    cancelAppointment,
    refetch: fetchAppointments,
  };
}
