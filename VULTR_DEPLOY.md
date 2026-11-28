# Deploying MEDIVISTA AI (Real Microsoft BiomedCLIP + Postgres + HTTPS) on Vultr

With Vultr credits, you can run the **full PyTorch + Microsoft BiomedCLIP vision-language stack** with **24/7 uptime** (no 50s sleep) and **permanent PostgreSQL** (no 30-day expiry).

---

## Step 1: Spin Up a Vultr VM
1. In **Vultr Dashboard** → **Deploy New Server**:
   - **Type:** Cloud Compute — Regular or High Performance
   - **Location:** Closest to you (e.g., Mumbai / Singapore / US)
   - **OS:** **Ubuntu 24.04 LTS**
   - **Plan:** **2 vCPU / 4 GB RAM** ($24/mo) or **4 vCPU / 8 GB RAM** ($48/mo) — plenty of headroom for PyTorch + BiomedCLIP!
   - *(Make sure ports `80`, `443`, and `22` are open in Firewall)*
2. Copy the VM **IPv4 address** (e.g. `203.0.113.42`).

---

## Step 2: SSH In & Start the Stack (3 Commands)
SSH into your Vultr server (`ssh root@<VULTR_IP>`) and run:

```bash
# 1. Install Docker & Compose plugin
curl -fsSL https://get.docker.com | sh

# 2. Clone your repository
git clone https://github.com/DeepenNehra/Rad_Core-Ai.git
cd Rad_Core-Ai

# 3. Set automatic HTTPS domain using sslip.io + launch everything
export DOMAIN=<VULTR_IP>.sslip.io
docker compose -f docker-compose.vultr.yml up -d --build
```
*(First build downloads CPU PyTorch + Microsoft BiomedCLIP weights ~3–4 minutes; every restart after that is instant!)*

Verify it's live:
```bash
curl https://<VULTR_IP>.sslip.io/api/v1/health
```

---

## Step 3: Point Vercel Frontend to Vultr
1. Open **Vercel Dashboard** → **Settings → Environment Variables**.
2. Update **`VITE_API_BASE_URL`** to:
   ```text
   https://<VULTR_IP>.sslip.io
   ```
3. **Redeploy** Vercel!
