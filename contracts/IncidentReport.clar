(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-LATITUDE u101)
(define-constant ERR-INVALID-LONGITUDE u102)
(define-constant ERR-INVALID-DISASTER-TYPE u103)
(define-constant ERR-INVALID-SEVERITY u104)
(define-constant ERR-INVALID-DESCRIPTION u105)
(define-constant ERR-INVALID-EVIDENCE-HASH u106)
(define-constant ERR-REPORT-ALREADY-EXISTS u107)
(define-constant ERR-REPORT-NOT-FOUND u108)
(define-constant ERR-INVALID-TIMESTAMP u109)
(define-constant ERR-INVALID-STATUS u110)
(define-constant ERR-MAX-REPORTS-EXCEEDED u111)
(define-constant ERR-INVALID-UPDATE-PARAM u112)
(define-constant ERR-UPDATE-NOT-ALLOWED u113)
(define-constant ERR-INVALID-REPORTER u114)
(define-constant ERR-INVALID-LOCATION-ACCURACY u115)
(define-constant ERR-INVALID-ADDITIONAL-META u116)
(define-constant ERR-INVALID-IMPACT-RADIUS u117)
(define-constant ERR-INVALID-AFFECTED-COUNT u118)
(define-constant ERR-INVALID-CATEGORY u119)
(define-constant ERR-INVALID-SUBCATEGORY u120)
(define-constant ERR-INVALID-PRIVACY-LEVEL u121)
(define-constant ERR-INVALID-URGENCY u122)
(define-constant ERR-INVALID-VERIFICATION-STATUS u123)
(define-constant ERR-INVALID-ARCHIVE-STATUS u124)

(define-data-var next-report-id uint u0)
(define-data-var max-reports uint u1000000)
(define-data-var submission-fee uint u100)
(define-data-var admin-principal (optional principal) none)

(define-map reports
  uint
  {
    reporter: principal,
    timestamp: uint,
    latitude: int,
    longitude: int,
    disaster-type: (string-ascii 32),
    severity: uint,
    description: (string-ascii 512),
    evidence-hash: (buff 32),
    status: (string-ascii 20),
    impact-radius: uint,
    affected-count: uint,
    category: (string-ascii 32),
    subcategory: (string-ascii 32),
    privacy-level: uint,
    urgency: uint,
    verification-status: bool,
    archive-status: bool
  }
)

(define-map reports-by-evidence
  (buff 32)
  uint)

(define-map report-updates
  uint
  {
    update-description: (string-ascii 512),
    update-severity: uint,
    update-timestamp: uint,
    updater: principal
  }
)

(define-read-only (get-report (id uint))
  (map-get? reports id)
)

(define-read-only (get-report-updates (id uint))
  (map-get? report-updates id)
)

(define-read-only (is-report-registered (hash (buff 32)))
  (is-some (map-get? reports-by-evidence hash))
)

(define-private (validate-latitude (lat int))
  (if (and (>= lat -90) (<= lat 90))
      (ok true)
      (err ERR-INVALID-LATITUDE))
)

(define-private (validate-longitude (lon int))
  (if (and (>= lon -180) (<= lon 180))
      (ok true)
      (err ERR-INVALID-LONGITUDE))
)

(define-private (validate-disaster-type (dtype (string-ascii 32)))
  (if (or (is-eq dtype "flood") (is-eq dtype "earthquake") (is-eq dtype "fire") (is-eq dtype "hurricane") (is-eq dtype "tornado"))
      (ok true)
      (err ERR-INVALID-DISASTER-TYPE))
)

(define-private (validate-severity (sev uint))
  (if (and (>= sev u1) (<= sev u10))
      (ok true)
      (err ERR-INVALID-SEVERITY))
)

(define-private (validate-description (desc (string-ascii 512)))
  (if (and (> (len desc) u0) (<= (len desc) u512))
      (ok true)
      (err ERR-INVALID-DESCRIPTION))
)

(define-private (validate-evidence-hash (hash (buff 32)))
  (if (is-eq (len hash) u32)
      (ok true)
      (err ERR-INVALID-EVIDENCE-HASH))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-impact-radius (radius uint))
  (if (<= radius u10000)
      (ok true)
      (err ERR-INVALID-IMPACT-RADIUS))
)

(define-private (validate-affected-count (count uint))
  (if (<= count u1000000)
      (ok true)
      (err ERR-INVALID-AFFECTED-COUNT))
)

(define-private (validate-category (cat (string-ascii 32)))
  (if (or (is-eq cat "natural") (is-eq cat "man-made") (is-eq cat "technological"))
      (ok true)
      (err ERR-INVALID-CATEGORY))
)

(define-private (validate-subcategory (subcat (string-ascii 32)))
  (if (> (len subcat) u0)
      (ok true)
      (err ERR-INVALID-SUBCATEGORY))
)

(define-private (validate-privacy-level (level uint))
  (if (<= level u5)
      (ok true)
      (err ERR-INVALID-PRIVACY-LEVEL))
)

(define-private (validate-urgency (urg uint))
  (if (and (>= urg u1) (<= urg u5))
      (ok true)
      (err ERR-INVALID-URGENCY))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-admin-principal (admin principal))
  (begin
    (try! (validate-principal admin))
    (asserts! (is-none (var-get admin-principal)) (err ERR-NOT-AUTHORIZED))
    (var-set admin-principal (some admin))
    (ok true)
  )
)

(define-public (set-max-reports (new-max uint))
  (begin
    (asserts! (> new-max u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-eq tx-sender (unwrap! (var-get admin-principal) (err ERR-NOT-AUTHORIZED))) (err ERR-NOT-AUTHORIZED))
    (var-set max-reports new-max)
    (ok true)
  )
)

(define-public (set-submission-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-eq tx-sender (unwrap! (var-get admin-principal) (err ERR-NOT-AUTHORIZED))) (err ERR-NOT-AUTHORIZED))
    (var-set submission-fee new-fee)
    (ok true)
  )
)

(define-public (submit-report
  (latitude int)
  (longitude int)
  (disaster-type (string-ascii 32))
  (severity uint)
  (description (string-ascii 512))
  (evidence-hash (buff 32))
  (impact-radius uint)
  (affected-count uint)
  (category (string-ascii 32))
  (subcategory (string-ascii 32))
  (privacy-level uint)
  (urgency uint)
)
  (let (
        (next-id (var-get next-report-id))
        (current-max (var-get max-reports))
        (admin (var-get admin-principal))
      )
    (asserts! (< next-id current-max) (err ERR-MAX-REPORTS-EXCEEDED))
    (try! (validate-latitude latitude))
    (try! (validate-longitude longitude))
    (try! (validate-disaster-type disaster-type))
    (try! (validate-severity severity))
    (try! (validate-description description))
    (try! (validate-evidence-hash evidence-hash))
    (try! (validate-impact-radius impact-radius))
    (try! (validate-affected-count affected-count))
    (try! (validate-category category))
    (try! (validate-subcategory subcategory))
    (try! (validate-privacy-level privacy-level))
    (try! (validate-urgency urgency))
    (asserts! (is-none (map-get? reports-by-evidence evidence-hash)) (err ERR-REPORT-ALREADY-EXISTS))
    (let ((admin-recipient (unwrap! admin (err ERR-NOT-AUTHORIZED))))
      (try! (stx-transfer? (var-get submission-fee) tx-sender admin-recipient))
    )
    (map-set reports next-id
      {
        reporter: tx-sender,
        timestamp: block-height,
        latitude: latitude,
        longitude: longitude,
        disaster-type: disaster-type,
        severity: severity,
        description: description,
        evidence-hash: evidence-hash,
        status: "pending",
        impact-radius: impact-radius,
        affected-count: affected-count,
        category: category,
        subcategory: subcategory,
        privacy-level: privacy-level,
        urgency: urgency,
        verification-status: false,
        archive-status: false
      }
    )
    (map-set reports-by-evidence evidence-hash next-id)
    (var-set next-report-id (+ next-id u1))
    (print { event: "report-submitted", id: next-id })
    (ok next-id)
  )
)

(define-public (update-report
  (report-id uint)
  (update-description (string-ascii 512))
  (update-severity uint)
)
  (let ((report (map-get? reports report-id)))
    (match report
      r
        (begin
          (asserts! (is-eq (get reporter r) tx-sender) (err ERR-NOT-AUTHORIZED))
          (asserts! (is-eq (get status r) "pending") (err ERR-UPDATE-NOT-ALLOWED))
          (try! (validate-description update-description))
          (try! (validate-severity update-severity))
          (map-set reports report-id
            {
              reporter: (get reporter r),
              timestamp: block-height,
              latitude: (get latitude r),
              longitude: (get longitude r),
              disaster-type: (get disaster-type r),
              severity: update-severity,
              description: update-description,
              evidence-hash: (get evidence-hash r),
              status: (get status r),
              impact-radius: (get impact-radius r),
              affected-count: (get affected-count r),
              category: (get category r),
              subcategory: (get subcategory r),
              privacy-level: (get privacy-level r),
              urgency: (get urgency r),
              verification-status: (get verification-status r),
              archive-status: (get archive-status r)
            }
          )
          (map-set report-updates report-id
            {
              update-description: update-description,
              update-severity: update-severity,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "report-updated", id: report-id })
          (ok true)
        )
      (err ERR-REPORT-NOT-FOUND)
    )
  )
)

(define-public (get-report-count)
  (ok (var-get next-report-id))
)

(define-public (check-report-existence (hash (buff 32)))
  (ok (is-report-registered hash))
)