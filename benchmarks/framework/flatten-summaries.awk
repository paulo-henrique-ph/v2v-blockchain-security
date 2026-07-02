function trim(s) { gsub(/^[ \t\r\n]+|[ \t\r\n]+$/, "", s); return s }
function strval(line, m) {
  if (match(line, /"[^"]*"[ \t]*:[ \t]*"[^"]*"/)) {
    m = substr(line, RSTART, RLENGTH)
    sub(/^"[^"]*"[ \t]*:[ \t]*"/, "", m)
    sub(/"[ \t]*,?[ \t]*$/, "", m)
    return m
  }
  return ""
}
function numval(line, m) {
  if (match(line, /:[ \t]*-?[0-9]+(\.[0-9]+)?/)) {
    m = substr(line, RSTART, RLENGTH)
    sub(/^:[ \t]*/, "", m)
    return m + 0
  }
  return 0
}
function flush() {
  if (seen) {
    printf "%s,%s,%s,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n", file, platform, timestamp, e2e_avg + 0, e2e_p95 + 0, consensus_avg + 0, query_avg + 0, tps_avg + 0, success_avg + 0, error_avg + 0
  }
}

BEGIN {
  print "file,platform,timestamp,e2e_avg,e2e_p95,consensus_avg,query_avg,tps_avg,success_avg,error_avg"
  seen = 0
}

FNR == 1 {
  if (NR > 1) flush()
  file = FILENAME
  platform = ""
  timestamp = ""
  e2e_avg = 0
  e2e_p95 = 0
  consensus_avg = 0
  query_avg = 0
  tps_avg = 0
  success_avg = 0
  error_avg = 0
  section = ""
  subsec = ""
  seen = 1
}

/"platform"[ \t]*:/ { platform = strval($0); next }
/"timestamp"[ \t]*:/ { timestamp = strval($0); next }

/"latency"[ \t]*:[ \t]*\{/ { section = "latency"; subsec = ""; next }
/"throughput"[ \t]*:[ \t]*\{/ { section = "throughput"; subsec = ""; next }
/"resources"[ \t]*:[ \t]*\{/ { section = "resources"; subsec = ""; next }
/"robustness"[ \t]*:[ \t]*\{/ { section = "robustness"; subsec = ""; next }
/"scalability"[ \t]*:[ \t]*\{/ { section = "scalability"; subsec = ""; next }

/"e2e"[ \t]*:[ \t]*\{/ { subsec = "e2e"; next }
/"consensus"[ \t]*:[ \t]*\{/ { subsec = "consensus"; next }
/"query"[ \t]*:[ \t]*\{/ { subsec = "query"; next }
/"tps"[ \t]*:[ \t]*\{/ { subsec = "tps"; next }
/"confirmationRate"[ \t]*:[ \t]*\{/ { subsec = "confirmationRate"; next }
/"rejectionRate"[ \t]*:[ \t]*\{/ { subsec = "rejectionRate"; next }
/"availability"[ \t]*:[ \t]*\{/ { subsec = "availability"; next }
/"errorRate"[ \t]*:[ \t]*\{/ { subsec = "errorRate"; next }

/"avg"[ \t]*:/ {
  x = numval($0)
  if (section == "latency" && subsec == "e2e") e2e_avg = x
  else if (section == "latency" && subsec == "consensus") consensus_avg = x
  else if (section == "latency" && subsec == "query") query_avg = x
  else if (section == "throughput" && subsec == "tps") tps_avg = x
  else if (section == "throughput" && subsec == "confirmationRate") success_avg = x
  else if (section == "robustness" && subsec == "errorRate") error_avg = x
  next
}

/"p95"[ \t]*:/ {
  x = numval($0)
  if (section == "latency" && subsec == "e2e") e2e_p95 = x
  next
}

END {
  flush()
}

