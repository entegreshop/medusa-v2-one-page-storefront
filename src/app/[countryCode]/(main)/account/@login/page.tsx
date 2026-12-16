import { Metadata } from "next"

import LoginTemplate from "@modules/account/templates/login-template"

export const metadata: Metadata = {
  title: "Sign in",
  description: "Çizgi Butik hesabınıza giriş yapın.",
}

export default function Login() {
  return <LoginTemplate />
}
