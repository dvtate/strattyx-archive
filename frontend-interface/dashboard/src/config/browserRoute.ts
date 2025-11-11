import { createBrowserHistory } from "history";
import { basepath } from "./constants";
const history = createBrowserHistory({ basename: basepath });
export default history;
