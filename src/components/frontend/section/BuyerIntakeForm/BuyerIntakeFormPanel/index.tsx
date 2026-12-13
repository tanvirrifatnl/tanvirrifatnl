'use client'

import Button from '@/components/frontend/ui/Button'
import { CheckCircleIcon } from '@/icons'
import styles from './index.module.css'
import { useBifsForm } from './useBifsForm'
import StepBasicInfo from './StepBasicInfo'
import StepFinances from './StepFinances'
import StepPreferences from './StepPreferences'
import StepAvailability from './StepAvailability'
import type { Props } from './types'
import { STEP_LABELS, DAYS, LABELS } from './types'
import Title from '@/components/frontend/ui/Title'

export default function BuyerIntakeFormPanel(props: Props) {
  const {
    step,
    setStep,
    loading,
    success,
    submitError,
    errs,
    clearErr,
    fullName,
    setFullName,
    email,
    setEmail,
    phone,
    setPhone,
    married,
    setMarried,
    spouseName,
    setSpouseName,
    spouseEmail,
    setSpouseEmail,
    preApproved,
    setPreApproved,
    sfAmt,
    setSfAmt,
    duAmt,
    setDuAmt,
    propType,
    setPropType,
    area,
    setArea,
    bedrooms,
    setBedrooms,
    washrooms,
    setWashrooms,
    oil,
    setOil,
    down,
    setDown,
    times,
    description,
    setDescription,
    special,
    setSpecial,
    consent,
    setConsent,
    editingDay,
    setEditingDay,
    editFrom,
    setEditFrom,
    editTo,
    setEditTo,
    editNa,
    setEditNa,
    goStep1,
    goStep2,
    goStep3,
    handleFormSubmit,
    restartForm,
    startEditDay,
    confirmTimeEdit,
    removeTime,
    initialData,
  } = useBifsForm(props)

  const progress = step * 25

  function handleEnterToNext(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      const form = e.currentTarget.closest('form')
      if (!form) return
      const focusable = Array.from(
        form.querySelectorAll<HTMLElement>(
          'input:not([type="hidden"]):not([type="checkbox"]):not([disabled]), textarea:not([disabled]), button:not([disabled])',
        ),
      )
      const idx = focusable.indexOf(e.currentTarget as HTMLElement)
      if (idx < focusable.length - 1) {
        focusable[idx + 1]?.focus()
      }
    }
  }

  function dotClass(i: number) {
    if (i < step) return `${styles.stepDot} ${styles.stepDotDone}`
    if (i === step) return `${styles.stepDot} ${styles.stepDotActive}`
    return styles.stepDot
  }

  function lblClass(i: number) {
    if (i < step) return `${styles.stepLbl} ${styles.stepLblDone}`
    if (i === step) return `${styles.stepLbl} ${styles.stepLblActive}`
    return styles.stepLbl
  }

  if (success) {
    return (
      <section className={styles.root}>
        <div className={styles.page}>
          <div className={styles.specialScreen}>
            <div className={styles.screenIcon}>
              <CheckCircleIcon size={32} />
            </div>
            <h1>Application Received</h1>
            <p>Thank you for reaching out. We&apos;ve captured your details and a member of our team will connect with you shortly.</p>
            <div className={styles.successLinks}>
              <Button
                variant="primary"
                onClick={() => (window.location.href = `mailto:${props.personalInfo?.email ?? 'info@tanvirrifatnl.ca'}`)}
              >
                Reach Out Directly
              </Button>
              <Button variant="outline" onClick={restartForm}>
                Start Over
              </Button>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className={styles.root}>
      <div className={styles.page}>
        <header className={styles.formHeader}>
          <Title
            eyebrow="Tanvir Rifat Realtor"
            title="Buyer Intake Form"
            subtitle="Share a few details about what you're looking for — we'll help you find the right property faster."
          />
          <div className={styles.noteBox}>
            Pre-approval isn&apos;t required to submit, but it can speed things up. You can always update details later.
          </div>
        </header>

        <form onSubmit={handleFormSubmit}>
          <input autoComplete="off" className={styles.botcheck} name="botcheck" type="checkbox" />
          {initialData?.id ? <input name="bifsId" type="hidden" value={initialData.id} /> : null}
          <input name="Full Name" type="hidden" value={fullName} />
          <input name="Email" type="hidden" value={email} />
          <input name="Phone" type="hidden" value={phone} />
          {married === 'yes' && (
            <>
              <input name="Spouse Name" type="hidden" value={spouseName} />
              <input name="Spouse Email" type="hidden" value={spouseEmail} />
            </>
          )}
          <input
            name="Marital Status"
            type="hidden"
            value={married === 'yes' ? 'Yes' : married === 'no' ? 'No' : ''}
          />
          <input
            name="Pre-Approved"
            type="hidden"
            value={preApproved === 'yes' ? 'Yes' : preApproved === 'no' ? 'No' : ''}
          />
          <input name="Pre-Approval Single Family ($)" type="hidden" value={sfAmt} />
          <input name="Pre-Approval 2-Unit ($)" type="hidden" value={duAmt} />
          <input
            name="Property Type"
            type="hidden"
            value={propType ? LABELS.propType[propType] : ''}
          />
          <input name="Area Preference" type="hidden" value={area ? LABELS.area[area] : ''} />
          <input name="Bedrooms" type="hidden" value={bedrooms} />
          <input name="Washrooms" type="hidden" value={washrooms} />
          <input
            name="Oil Heating OK"
            type="hidden"
            value={oil === 'yes' ? 'Yes' : oil === 'no' ? 'No' : ''}
          />
          <input
            name="Less Than 20pct Down"
            type="hidden"
            value={down === 'yes' ? 'Yes' : down === 'no' ? 'No' : ''}
          />
          <input name="Description" type="hidden" value={description} />
          <input name="Special Requests" type="hidden" value={special} />
          {DAYS.map(({ key, label }) => (
            <input
              key={key}
              name={`Availability - ${label}`}
              type="hidden"
              value={times[key].length > 0 ? times[key].join(', ') : 'Not set'}
            />
          ))}

          <div className={styles.progressWrap}>
            <div className={styles.stepLabels}>
              {STEP_LABELS.map((label, i) => (
                <div className={lblClass(i + 1)} key={label}>
                  {label}
                </div>
              ))}
            </div>
            <div className={styles.stepsTrack}>
              {[1, 2, 3, 4].map((i) => (
                <div className={styles.stepFragment} key={i}>
                  <div className={dotClass(i)}>{i < step ? 'Done' : i}</div>
                  {i < 4 && (
                    <div className={`${styles.stepLine} ${i < step ? styles.stepLineDone : ''}`} />
                  )}
                </div>
              ))}
            </div>
            <div className={styles.progressBar}>
              <div className={styles.progressFill} style={{ width: `${progress}%` }} />
            </div>
          </div>

          {submitError ? <div className={styles.submitError}>{submitError}</div> : null}

          {step === 1 && (
            <StepBasicInfo
              fullName={fullName}
              setFullName={setFullName}
              email={email}
              setEmail={setEmail}
              phone={phone}
              setPhone={setPhone}
              married={married}
              setMarried={setMarried}
              spouseName={spouseName}
              setSpouseName={setSpouseName}
              spouseEmail={spouseEmail}
              setSpouseEmail={setSpouseEmail}
              preApproved={preApproved}
              setPreApproved={setPreApproved}
              errs={errs}
              clearErr={clearErr}
              onContinue={goStep1}
              onEnterNext={handleEnterToNext}
            />
          )}

          {step === 2 && (
            <StepFinances
              preApproved={preApproved}
              sfAmt={sfAmt}
              setSfAmt={setSfAmt}
              duAmt={duAmt}
              setDuAmt={setDuAmt}
              errs={errs}
              clearErr={clearErr}
              onContinue={goStep2}
              onBack={() => setStep(1)}
              onEnterNext={handleEnterToNext}
            />
          )}

          {step === 3 && (
            <StepPreferences
              propType={propType}
              setPropType={setPropType}
              area={area}
              setArea={setArea}
              bedrooms={bedrooms}
              setBedrooms={setBedrooms}
              washrooms={washrooms}
              setWashrooms={setWashrooms}
              oil={oil}
              setOil={setOil}
              down={down}
              setDown={setDown}
              errs={errs}
              clearErr={clearErr}
              onContinue={goStep3}
              onBack={() => setStep(2)}
              onEnterNext={handleEnterToNext}
            />
          )}

          {step === 4 && (
            <StepAvailability
              times={times}
              removeTime={removeTime}
              startEditDay={startEditDay}
              confirmTimeEdit={confirmTimeEdit}
              editingDay={editingDay}
              setEditingDay={setEditingDay}
              editFrom={editFrom}
              setEditFrom={setEditFrom}
              editTo={editTo}
              setEditTo={setEditTo}
              editNa={editNa}
              setEditNa={setEditNa}
              description={description}
              setDescription={setDescription}
              special={special}
              setSpecial={setSpecial}
              consent={consent}
              setConsent={setConsent}
              errs={errs}
              clearErr={clearErr}
              submitError={submitError}
              loading={loading}
              initialData={initialData}
              onBack={() => setStep(3)}
              onEnterNext={handleEnterToNext}
            />
          )}
        </form>
      </div>
    </section>
  )
}
