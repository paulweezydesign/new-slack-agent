#!/usr/bin/env bash
set -euo pipefail

# Installs on Linux Mint (Ubuntu LTS base):
# - Docker Engine + Compose plugin
# - Redis
# - PostgreSQL
# - nvm (plus latest LTS Node)
# - Astral uv
#
# Does NOT install MongoDB (use Atlas, Docker, or your own setup if the app needs it).
#
# Usage:
#   chmod +x install-linuxmint.sh
#   ./install-linuxmint.sh

if ! command -v apt-get >/dev/null 2>&1; then
  echo "This script supports Debian-based systems with apt-get."
  exit 1
fi

if [[ -f /etc/os-release ]]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  if [[ "${ID:-}" != "linuxmint" ]]; then
    echo "This script is intended for Linux Mint. Detected ID=${ID:-unknown}."
    echo "For Ubuntu with MongoDB, use install.sh instead."
    exit 1
  fi
else
  echo "Missing /etc/os-release; cannot verify Linux Mint."
  exit 1
fi

# Mint sets VERSION_CODENAME to the Mint release (e.g. virginia) but Docker/apt repos
# need the underlying Ubuntu series (UBUNTU_CODENAME: jammy, noble, ...).
APT_CODENAME="${UBUNTU_CODENAME:-${VERSION_CODENAME:-}}"
if [[ -z "${APT_CODENAME}" ]]; then
  echo "Could not determine Ubuntu base codename (UBUNTU_CODENAME / VERSION_CODENAME)."
  exit 1
fi

if [[ "${EUID}" -eq 0 ]]; then
  SUDO=""
  TARGET_USER="${SUDO_USER:-root}"
else
  SUDO="sudo"
  TARGET_USER="${USER}"
fi

if [[ -z "${TARGET_USER}" || "${TARGET_USER}" == "root" ]]; then
  echo "Warning: nvm/uv will install for root. Run as a normal user for best results."
fi

run_as_target_user() {
  if [[ "${TARGET_USER}" == "root" ]]; then
    bash -lc "$1"
  else
    sudo -u "${TARGET_USER}" bash -lc "$1"
  fi
}

echo "==> Using Ubuntu base series for apt/Docker: ${APT_CODENAME} (Mint: ${VERSION_CODENAME:-unknown})"

echo "==> Installing apt prerequisites"
${SUDO} apt-get update
${SUDO} apt-get install -y ca-certificates curl gnupg lsb-release software-properties-common apt-transport-https

echo "==> Setting up Docker repository"
${SUDO} install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | ${SUDO} gpg --dearmor -o /etc/apt/keyrings/docker.gpg
${SUDO} chmod a+r /etc/apt/keyrings/docker.gpg

ARCH="$(dpkg --print-architecture)"
echo \
  "deb [arch=${ARCH} signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu ${APT_CODENAME} stable" \
  | ${SUDO} tee /etc/apt/sources.list.d/docker.list >/dev/null

echo "==> Installing Docker, Redis, PostgreSQL"
${SUDO} apt-get update
${SUDO} apt-get install -y \
  docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin \
  redis-server postgresql postgresql-contrib

echo "==> Enabling and starting services"
${SUDO} systemctl enable --now docker
${SUDO} systemctl enable --now redis-server
${SUDO} systemctl enable --now postgresql

if id -nG "${TARGET_USER}" | tr ' ' '\n' | grep -xq docker; then
  echo "==> ${TARGET_USER} is already in docker group"
else
  echo "==> Adding ${TARGET_USER} to docker group"
  ${SUDO} usermod -aG docker "${TARGET_USER}"
fi

echo "==> Installing nvm for ${TARGET_USER}"
run_as_target_user "curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash"
run_as_target_user "export NVM_DIR=\"\$HOME/.nvm\" && [ -s \"\$NVM_DIR/nvm.sh\" ] && . \"\$NVM_DIR/nvm.sh\" && nvm install --lts && nvm alias default lts/*"

echo "==> Installing Astral uv for ${TARGET_USER}"
run_as_target_user "curl -LsSf https://astral.sh/uv/install.sh | sh"

echo
echo "Installation complete."
echo "- Re-login (or run: newgrp docker) before using Docker without sudo."
echo "- Open a new shell so nvm/uv are loaded."
echo "- This stack omits MongoDB. Point MONGODB_URI at Atlas, a container, or another host if required."
echo
echo "Quick checks:"
echo "  docker --version"
echo "  docker compose version"
echo "  redis-server --version"
echo "  psql --version"
echo "  bash -lc 'source ~/.nvm/nvm.sh && node -v && npm -v'"
echo "  uv --version"
