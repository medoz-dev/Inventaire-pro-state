"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "./ui/button";
import { useTranslation } from "@/context/TranslationContext";

export default function HelpDialog({ isOpen, setIsOpen }: { isOpen: boolean, setIsOpen: (open: boolean) => void }) {
  const { t } = useTranslation();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-2xl border-slate-200 bg-white">
        <DialogHeader>
          <DialogTitle className="font-headline font-bold text-[#0A192F]">{t('help.title')}</DialogTitle>
          <DialogDescription className="text-xs">{t('help.subtitle')}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto p-1 pr-4">
            <Accordion type="single" collapsible className="w-full" defaultValue="guide">
                <AccordionItem value="guide">
                    <AccordionTrigger className="font-semibold text-sm text-[#0A192F]">{t('help.q1')}</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-slate-600">
                        <p>{t('help.a1_1')}</p>
                        <p>{t('help.a1_2')}</p>
                        <p>{t('help.a1_3')}</p>
                        <p>{t('help.a1_4')}</p>
                        <p>{t('help.a1_5')}</p>
                    </AccordionContent>
                </AccordionItem>

                <AccordionItem value="special-calc">
                    <AccordionTrigger className="font-semibold text-sm text-[#0A192F]">{t('help.q2')}</AccordionTrigger>
                    <AccordionContent className="text-sm text-slate-600">{t('help.a2')}</AccordionContent>
                </AccordionItem>

                <AccordionItem value="subscription">
                    <AccordionTrigger className="font-semibold text-sm text-[#0A192F]">{t('help.q3')}</AccordionTrigger>
                    <AccordionContent className="text-sm text-slate-600">{t('help.a3')}</AccordionContent>
                </AccordionItem>

                <AccordionItem value="support">
                    <AccordionTrigger className="font-semibold text-sm text-[#0A192F]">{t('help.q4')}</AccordionTrigger>
                    <AccordionContent className="text-sm text-slate-600">
                        <p>{t('help.a4')}</p>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
        <DialogFooter>
          <Button variant="outline" className="border-slate-200" onClick={() => setIsOpen(false)}>{t('common.close')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
