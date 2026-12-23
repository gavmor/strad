import {render, h} from "preact"
import {QueryClient, QueryClientProvider} from "@tanstack/react-query"
import {App} from "./App"
import "./test-results"
import "./reset.css"
import "./global-types"

const queryClient = new QueryClient()

render(<QueryClientProvider client={queryClient}><App /></QueryClientProvider>, document.getElementById("app")!)
