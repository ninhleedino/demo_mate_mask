import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import axios from "axios";

const BACKEND = "http://localhost:5050";

export default function LoginWithMetaMask({ onLogin }) {
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) return;

    axios
      .get(`${BACKEND}/api/auth/authenticate`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data?.address) {
          setAddress(res.data.address);
          setIsLoggedIn(true);
          onLogin?.(token);
        }
      })
      .catch(() => {
        localStorage.removeItem("authToken");
        setIsLoggedIn(false);
        setAddress("");
      });
  }, [onLogin]);

  async function connectWallet() {
    if (!window.ethereum) throw new Error("MetaMask chưa được cài đặt");
    const [acc] = await window.ethereum.request({
      method: "eth_requestAccounts",
    });
    setAddress(acc);
    return acc;
  }

  async function login() {
    setError(null);
    setLoading(true);
    try {
      const acc = address || (await connectWallet());

      const nonceResp = await axios.get(`${BACKEND}/api/auth/nonce`, {
        params: { address: acc },
      });
      const { nonce } = nonceResp.data;

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const signature = await signer.signMessage(nonce);

      const verifyResp = await axios.post(`${BACKEND}/api/auth/verify`, {
        address: acc,
        signature,
      });
      const { token } = verifyResp.data;

      localStorage.setItem("authToken", token);
      setIsLoggedIn(true);
      setAddress(acc);
      onLogin?.(token);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      const token = localStorage.getItem("authToken");
      if (token) {
        await axios.post(
          `${BACKEND}/api/auth/logout`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
    } catch (err) {
      console.warn("Logout failed (server side):", err.message);
    } finally {
      localStorage.removeItem("authToken");
      setIsLoggedIn(false);
      setAddress("");
      onLogin?.(null);
    }
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {!isLoggedIn ? (
          <button onClick={login} disabled={loading}>
            {loading ? "Processing..." : "Login with MetaMask"}
          </button>
        ) : (
          <button onClick={logout}>Logout</button>
        )}
        <div style={{ marginLeft: 10 }}>
          {address ? `Connected: ${address}` : "Not connected"}
        </div>
      </div>
      {error && <div style={{ color: "red", marginTop: 8 }}>{error}</div>}
    </div>
  );
}
