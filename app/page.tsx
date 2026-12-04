import { redirect } from "next/navigation";

// Pradinis adresas veda į „Mano kelionės“; neprisijungusį naudotoją iš ten nukreips į prisijungimą.
export default function Pradzia() {
  redirect("/keliones");
}
