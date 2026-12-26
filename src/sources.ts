// Edit these sources and deploy the Worker to change the unified repository.
export const paseoArmFallback = { id: 'paseo', repository: 'zhzy0077/paseo-pkgs' } as const;

export const sources = {
  repositories: [
    { id: 'ghostty', baseUrl: 'https://download.copr.fedorainfracloud.org/results/scottames/ghostty/fedora-$releasever-$basearch/' },
    { id: 'globalprotect', baseUrl: 'https://download.copr.fedorainfracloud.org/results/yuezk/globalprotect-openconnect/fedora-$releasever-$basearch/' },
    { id: 'vscode', baseUrl: 'https://packages.microsoft.com/yumrepos/vscode/' },
    { id: 'edge', baseUrl: 'https://packages.microsoft.com/yumrepos/edge/' },
    { id: 'microsoft', baseUrl: 'https://packages.microsoft.com/rhel/10/prod/' },
    { id: 'cloudflared', baseUrl: 'https://pkg.cloudflare.com/cloudflared/rpm/' },
  ],
  github: [
    { id: 'deskflow', repository: 'deskflow/deskflow', assetPattern: '^deskflow-[^-]+-fedora-$releasever-$basearch\\.rpm$' },
    { id: 'teams-for-linux', repository: 'IsmaelMartinez/teams-for-linux', assetPattern: '^teams-for-linux-.+\\.$basearch\\.rpm$' },
    { id: 'clash-verge-rev', repository: 'Clash-Verge-rev/clash-verge-rev', assetPattern: '^Clash\\.Verge-.+\\.$basearch\\.rpm$' },
    { id: 'bitwarden', repository: 'bitwarden/clients', assetPattern: '^bit-Bitwarden-.+-$basearch\\.rpm$' },
    { id: 'paseo-upstream', repository: 'getpaseo/paseo', assetPattern: '^Paseo-$tagversion-$basearch\\.rpm$' },
    { id: 'winc', repository: 'DEEIX-AI/Winc', assetPattern: '^Winc-$tagversion-linux-$nodearch\\.rpm$' },
    { id: 'dbx', repository: 't8y2/dbx', assetPattern: '^DBX[-_]$tagversion(?:-[0-9]+\\.$basearch|_$nodearch)\\.rpm$' },
  ],
} as const;
