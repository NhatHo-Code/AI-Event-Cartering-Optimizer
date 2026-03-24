import { createBrowserRouter } from "react-router";
import { AdminDashboard } from "./pages/AdminDashboard";
import { CreateEvent } from "./pages/CreateEvent";
import { EventDetails } from "./pages/EventDetails";
import { RSVPForm } from "./pages/RSVPForm";
import { NotFound } from "./pages/NotFound";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: AdminDashboard,
  },
  {
    path: "/create-event",
    Component: CreateEvent,
  },
  {
    path: "/event/:eventId",
    Component: EventDetails,
  },
  {
    path: "/rsvp/:eventId",
    Component: RSVPForm,
  },
  {
    path: "*",
    Component: NotFound,
  },
]);
