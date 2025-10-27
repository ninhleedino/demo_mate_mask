import React, { useState } from 'react'
import LoginWithMetaMask from './components/LoginWithMetaMask'

export default function App(){
  const [token, setToken] = useState(null)
  return (
    <div style={{padding:20,fontFamily:'Arial, sans-serif'}}>
      <h2>MetaMask Login Demo</h2>
      <LoginWithMetaMask onLogin={t=>setToken(t)} />
      {token && (
        <div style={{marginTop:20}}>
          <h3>JWT token (store securely):</h3>
          <textarea readOnly rows={6} style={{width:'100%'}} value={token} />
        </div>
      )}
    </div>
  )
}