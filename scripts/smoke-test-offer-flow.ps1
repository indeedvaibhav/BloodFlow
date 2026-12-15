[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string] $RequesterEmail,

    [Parameter(Mandatory = $true)]
    [string] $DonorEmail,

    [Parameter(Mandatory = $true)]
    [long] $RequestId,

    [string] $BaseUrl = "http://localhost:8081"
)

$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Net.Http

function Read-PlainPassword([string] $Prompt) {
    $secure = Read-Host -Prompt $Prompt -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        $secure.Dispose()
    }
}

function Login([string] $Email, [string] $Password) {
    $body = @{ email = $Email; password = $Password } | ConvertTo-Json
    return Invoke-RestMethod -Method Post `
        -Uri "$script:BaseUrl/api/v1/identity/login" `
        -ContentType "application/json" -Body $body
}

function Invoke-PatchJson([string] $Uri, [string] $Token) {
    $patchMethod = [System.Net.Http.HttpMethod]::new("PATCH")
    $message = [System.Net.Http.HttpRequestMessage]::new(
        $patchMethod,
        [Uri] $Uri
    )
    $message.Headers.Authorization =
        New-Object System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", $Token)

    $response = $script:httpClient.SendAsync($message).GetAwaiter().GetResult()
    $content = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
    if (-not $response.IsSuccessStatusCode) {
        throw "PATCH $Uri failed with HTTP $([int]$response.StatusCode): $content"
    }
    if ($content) { return $content | ConvertFrom-Json }
    return $null
}

$BaseUrl = $BaseUrl.TrimEnd('/')
$requesterPassword = Read-PlainPassword "Password for requester $RequesterEmail"
$donorPassword = Read-PlainPassword "Password for donor $DonorEmail"
$requester = Login $RequesterEmail $requesterPassword
$donor = Login $DonorEmail $donorPassword
$requesterPassword = $null
$donorPassword = $null

if ($requester.id -eq $donor.id) {
    throw "Requester and donor must be two different accounts."
}

$script:httpClient = New-Object System.Net.Http.HttpClient
try {
    try {
        $offer = Invoke-RestMethod -Method Post `
            -Uri "$BaseUrl/api/v1/requests/$RequestId/offers" `
            -Headers @{ Authorization = "Bearer $($donor.accessToken)" }
    }
    catch {
        if ($_.Exception.Response -and
                [int]$_.Exception.Response.StatusCode -eq 409) {
            $existingOffers = @(Invoke-RestMethod -Method Get `
                -Uri "$BaseUrl/api/v1/requests/$RequestId/offers" `
                -Headers @{ Authorization = "Bearer $($requester.accessToken)" })
            $offer = $existingOffers |
                Where-Object { $_.donorUserId -eq $donor.id -and $_.status -eq "PENDING" } |
                Select-Object -First 1
        }
        if (-not $offer) { throw }
    }

    if ($offer.status -ne "PENDING") {
        throw "Expected the newly submitted offer to be PENDING; got '$($offer.status)'."
    }

    $offers = @(Invoke-RestMethod -Method Get `
        -Uri "$BaseUrl/api/v1/requests/$RequestId/offers" `
        -Headers @{ Authorization = "Bearer $($requester.accessToken)" })
    if (-not ($offers | Where-Object { $_.id -eq $offer.id })) {
        throw "Requester could not see the donor's offer."
    }

    $accepted = Invoke-PatchJson `
        "$BaseUrl/api/v1/requests/$RequestId/offers/$($offer.id)/accept" `
        $requester.accessToken
    if ($accepted.status -ne "ACCEPTED") {
        throw "Expected accepted status; got '$($accepted.status)'."
    }

    $mine = @(Invoke-RestMethod -Method Get `
        -Uri "$BaseUrl/api/v1/donors/offers/mine" `
        -Headers @{ Authorization = "Bearer $($donor.accessToken)" })
    $result = $mine | Where-Object { $_.offerId -eq $offer.id } | Select-Object -First 1
    if (-not $result) { throw "Accepted offer was missing from donor offer history." }
    if ($result.offerStatus -ne "ACCEPTED" -or $result.requestStatus -ne "MATCHED") {
        throw "Unexpected final statuses: offer=$($result.offerStatus), request=$($result.requestStatus)."
    }
    if ($result.requesterName -ne $requester.name -or $result.requesterPhone -ne $requester.phone) {
        throw "Accepted donor history did not contain the requester's expected contact details."
    }

    [pscustomobject]@{
        RequestId = $RequestId
        OfferId = $offer.id
        OfferStatus = $result.offerStatus
        RequestStatus = $result.requestStatus
        RequesterContactVisibleToAcceptedDonor = $true
    }
}
finally {
    $script:httpClient.Dispose()
}
