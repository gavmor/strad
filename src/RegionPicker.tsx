import {h} from "preact"
import {useEffect, useRef, useState} from "preact/hooks"
import {regions, Region} from "./weather"

export function RegionPicker({region, onChange}: {region: Region; onChange: (region: Region) => void}) {
  const [customRegion, setCustomRegion] = useState<Region | null>(null)
  const [message, setMessage] = useState("")
  const [locating, setLocating] = useState(false)
  const locationRequest = useRef(0)

  useEffect(() => () => {locationRequest.current++}, [])

  function selectRegion(index: number) {
    locationRequest.current++
    setLocating(false)
    setMessage("")
    const selected = index === -1 ? customRegion : regions[index]
    if (selected) onChange(selected)
  }

  function useLocation() {
    const request = ++locationRequest.current
    setMessage("")
    if (!navigator.geolocation) {
      setMessage("Location is not available in this browser.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(position => {
      if (request !== locationRequest.current) return
      const selected = {name: "Your location", latitude: position.coords.latitude, longitude: position.coords.longitude}
      setCustomRegion(selected)
      onChange(selected)
      setLocating(false)
    }, error => {
      if (request !== locationRequest.current) return
      setLocating(false)
      setMessage(error.code === error.PERMISSION_DENIED ? "Location permission was denied." : "Could not determine your location.")
    }, {timeout: 15000, maximumAge: 300000})
  }

  const selectedIndex = region === customRegion ? -1 : regions.indexOf(region)
  return <div class="region-controls">
    <label>EXPLORE A REGION<select value={selectedIndex} onChange={event => selectRegion(Number(event.currentTarget.value))}>
      {regions.map((item, index) => <option value={index}>{item.name}</option>)}
      {customRegion && <option value={-1}>Your location</option>}
    </select></label>
    <button type="button" onClick={useLocation} disabled={locating}>{locating ? "Finding location…" : "Use my location"}</button>
    {message && <span class="location-message" role="alert">{message}</span>}
  </div>
}
