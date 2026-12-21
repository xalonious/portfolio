import { getSSHVisitorToken } from "./ssh-token"

function formatSSHCommand(username: string): string {
  return `ssh -p 2323 ${username}@term.whoisxander.dev`
}

const PORTFOLIO_USERNAME = "portfolio"
export const SSH_PORTFOLIO_COMMAND = formatSSHCommand(PORTFOLIO_USERNAME)

export function getSSHPortfolioCommand(): string {
  return formatSSHCommand(getSSHVisitorToken() ?? PORTFOLIO_USERNAME)
}

export async function copySSHCommand(command: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(command)
    return true
  } catch { return false }
}
